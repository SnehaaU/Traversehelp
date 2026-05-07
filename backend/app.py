from flask import Flask, request, jsonify, send_from_directory, render_template, abort, redirect, url_for
from flask_cors import CORS
from pymongo import MongoClient
from bson import ObjectId
import bcrypt
from datetime import datetime, timedelta
from jose import jwt
import os
import logging
from logging.handlers import RotatingFileHandler
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure Flask app
app = Flask(__name__, 
            template_folder='../templates',
            static_folder='../static',
            static_url_path='/static')

# Configure CORS
CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:5000", "http://127.0.0.1:5000"],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
        "supports_credentials": True
    }
})

# Configure logging
if not os.path.exists('logs'):
    os.mkdir('logs')
file_handler = RotatingFileHandler('logs/app.log', maxBytes=10240, backupCount=10)
file_handler.setFormatter(logging.Formatter(
    '%(asctime)s %(levelname)s: %(message)s [in %(pathname)s:%(lineno)d]'
))
file_handler.setLevel(logging.INFO)
app.logger.addHandler(file_handler)
app.logger.setLevel(logging.INFO)
app.logger.info('TraverseHelp startup')

# Error handlers
@app.errorhandler(404)
def not_found_error(error):
    app.logger.error(f'Page not found: {request.url}')
    return render_template('404.html'), 404

@app.errorhandler(500)
def internal_error(error):
    app.logger.error(f'Server Error: {error}')
    return render_template('500.html'), 500

# Frontend Routes
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/login')
def login_page():
    return render_template('login.html')

@app.route('/register')
def register_page():
    return render_template('register.html')

@app.route('/new-dashboard')
def new_dashboard_page():
    return render_template('new-dashboard.html')

@app.route('/my-graphs')
def my_graphs_page():
    return render_template('my-graphs.html')

@app.route('/profile')
def profile():
    return render_template('profile.html')

@app.route('/graph-visualizer')
def graph_visualizer():
    return render_template('graph-vis.html')

@app.route('/graph/<graph_id>')
def view_graph(graph_id):
    return render_template('graph-vis.html')

# Serve static files
@app.route('/static/<path:filename>')
def serve_static(filename):
    try:
        return send_from_directory(app.static_folder, filename)
    except Exception as e:
        app.logger.error(f"Error serving static file {filename}: {str(e)}")
        abort(404)

# MongoDB connection
try:
    client = MongoClient(os.getenv('MONGODB_URI', 'mongodb://localhost:27017/'))
    # Test the connection
    client.admin.command('ping')
    app.logger.info("Successfully connected to MongoDB!")
except Exception as e:
    app.logger.error(f"Error connecting to MongoDB: {e}")
    exit(1)

db = client['traversehelp']
users_collection = db['users']
mygraph_collection = db['mygraph']
activities_collection = db['activities']
algorithm_runs_collection = db['algorithm_runs']

# JWT configuration
SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'your-secret-key')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

# Authentication middleware
def token_required(f):
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get('Authorization')
        
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
        
        if not token:
            return jsonify({'error': 'Token is missing'}), 401
        
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            current_user = users_collection.find_one({'_id': ObjectId(payload['user_id'])})
            if not current_user:
                return jsonify({'error': 'User not found'}), 401
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Token has expired'}), 401
        except jwt.JWTError:
            return jsonify({'error': 'Invalid token'}), 401
        
        return f(current_user, *args, **kwargs)
    decorated.__name__ = f.__name__
    return decorated

# API Routes
@app.route('/api/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Check if user already exists
        if users_collection.find_one({"email": data['email']}):
            return jsonify({"error": "Email already registered"}), 400
        
        # Hash password
        hashed_password = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt())
        
        # Create user document
        user = {
            "name": data['name'],
            "email": data['email'],
            "password": hashed_password,
            "created_at": datetime.utcnow()
        }
        
        # Insert user into database
        result = users_collection.insert_one(user)
        
        # Create access token
        access_token = create_access_token({"user_id": str(result.inserted_id)})
        
        app.logger.info(f"New user registered: {data['email']}")
        return jsonify({
            "message": "User registered successfully",
            "access_token": access_token,
            "is_new_user": True,
            "user": {
                "id": str(result.inserted_id),
                "name": data['name'],
                "email": data['email'],
                "created_at": user['created_at'].isoformat()
            }
        }), 201
        
    except Exception as e:
        app.logger.error(f"Registration error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        # Find user by email
        user = users_collection.find_one({"email": data['email']})
        if not user:
            return jsonify({"error": "Invalid email or password"}), 401
        
        # Verify password
        if not bcrypt.checkpw(data['password'].encode('utf-8'), user['password']):
            return jsonify({"error": "Invalid email or password"}), 401
        
        # Create access token
        access_token = create_access_token({"user_id": str(user['_id'])})
        
        app.logger.info(f"User logged in: {data['email']}")
        return jsonify({
            "message": "Login successful",
            "access_token": access_token,
            "user": {
                "id": str(user['_id']),
                "name": user['name'],
                "email": user['email']
            }
        }), 200
        
    except Exception as e:
        app.logger.error(f"Login error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/user/profile', methods=['GET'])
@token_required
def get_user_profile(current_user):
    try:
        user_id = str(current_user['_id'])

        # ✅ Count total graphs created by the user
        graph_count = mygraph_collection.count_documents({'user_id': user_id})

        # ✅ Default to 0 if not tracked yet
        algorithms_run = current_user.get('algorithms_run', 0)

        user_data = {
            'id': user_id,
            'name': current_user['name'],
            'email': current_user['email'],
            'created_at': current_user['created_at'].isoformat(),
            'graph_count': graph_count,
            'algorithms_run': algorithms_run
        }
        return jsonify(user_data), 200
    except Exception as e:
        app.logger.error(f"Error fetching user profile: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/mygraphs/recent', methods=['GET'])
@token_required
def get_recent_graphs(current_user):
    try:
        # Fetch up to 3 most recent graphs created by the user
        recent_graphs = list(
            mygraph_collection.find(
                {'user_id': str(current_user['_id'])},
                {'algorithm_results': 1, 'name': 1, 'created_at': 1}  # Include algorithm_results
            )
            .sort('created_at', -1)
            .limit(3)
        )

        for graph in recent_graphs:
            graph['id'] = str(graph['_id'])
            graph['created_at'] = graph.get('created_at', datetime.utcnow()).isoformat()
            # Sort algorithm results by timestamp in descending order
            if 'algorithm_results' in graph:
                graph['algorithm_results'].sort(key=lambda x: x.get('timestamp', datetime.utcnow()), reverse=True)
            del graph['_id']

        return jsonify(recent_graphs), 200

    except Exception as e:
        app.logger.error(f"Error fetching recent graphs: {str(e)}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/user/profile', methods=['PUT'])
@token_required
def update_user_profile(current_user):
    try:
        data = request.get_json()
        update_data = {
            'name': data.get('name'),
            'updated_at': datetime.utcnow()
        }
        
        result = users_collection.update_one(
            {'_id': current_user['_id']},
            {'$set': update_data}
        )
        
        if result.modified_count == 0:
            return jsonify({"error": "No changes made"}), 400
        
        app.logger.info(f"User profile updated: {current_user['email']}")
        return jsonify({"message": "Profile updated successfully"}), 200
    except Exception as e:
        app.logger.error(f"Error updating user profile: {str(e)}")
        return jsonify({"error": str(e)}), 500

# MyGraph API Routes
@app.route('/api/mygraphs', methods=['GET'])
@token_required
def get_my_graphs(current_user):
    try:
        # Fetch all graphs for the user
        graphs = list(mygraph_collection.find({'user_id': str(current_user['_id'])}))

        # Process each graph
        for graph in graphs:
            graph['id'] = str(graph['_id'])
            graph['created_at'] = graph.get('created_at', datetime.utcnow()).isoformat()
            
            # Add latest algorithm result if available
            if 'algorithm_results' in graph and graph['algorithm_results']:
                # Sort algorithm results by timestamp in descending order
                graph['algorithm_results'].sort(key=lambda x: x.get('timestamp', datetime.utcnow()), reverse=True)
                graph['latest_algorithm_result'] = graph['algorithm_results'][0]
            else:
                graph['latest_algorithm_result'] = None # Ensure the field exists even if no results

            del graph['_id']

        return jsonify(graphs), 200
    except Exception as e:
        app.logger.error(f"Error fetching my graphs: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/mygraphs', methods=['POST'])
@token_required
def create_my_graph(current_user):
    try:
        data = request.get_json()
        graph = {
            'user_id': str(current_user['_id']),
            'name': data.get('name', 'Untitled Graph'),
            'nodes': data.get('nodes', []),
            'edges': data.get('edges', []),
            'algorithm_results': data.get('algorithm_results', []),
            'created_at': datetime.utcnow()
        }
        result = mygraph_collection.insert_one(graph)
        return jsonify({
            'message': 'Graph created successfully',
            'id': str(result.inserted_id)
        }), 201
    except Exception as e:
        app.logger.error(f"Error creating my graph: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/mygraphs/<graph_id>', methods=['GET'])
@token_required
def get_my_graph(current_user, graph_id):
    try:
        graph = mygraph_collection.find_one({
            '_id': ObjectId(graph_id),
            'user_id': str(current_user['_id'])
        })
        if graph:
            graph['id'] = str(graph['_id'])
            graph['created_at'] = graph.get('created_at', datetime.utcnow()).isoformat()
            del graph['_id']
            return jsonify(graph), 200
        return jsonify({'error': 'Graph not found'}), 404
    except Exception as e:
        app.logger.error(f"Error fetching graph {graph_id}: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/mygraphs/<graph_id>', methods=['PUT'])
@token_required
def update_my_graph(current_user, graph_id):
    try:
        data = request.get_json()
        update_data = {
            'name': data.get('name'),
            'nodes': data.get('nodes'),
            'edges': data.get('edges'),
            'updated_at': datetime.utcnow()
        }
        
        result = mygraph_collection.update_one(
            {
                '_id': ObjectId(graph_id),
                'user_id': str(current_user['_id'])
            },
            {'$set': update_data}
        )
        
        if result.modified_count == 0:
            return jsonify({'error': 'Graph not found or no changes made'}), 404
        
        return jsonify({'message': 'Graph updated successfully'}), 200
    except Exception as e:
        app.logger.error(f"Error updating graph {graph_id}: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/mygraphs/<graph_id>', methods=['DELETE'])
@token_required
def delete_my_graph(current_user, graph_id):
    try:
        result = mygraph_collection.delete_one({
            '_id': ObjectId(graph_id),
            'user_id': str(current_user['_id'])
        })
        
        if result.deleted_count == 0:
            return jsonify({'error': 'Graph not found'}), 404
        
        return jsonify({'message': 'Graph deleted successfully'}), 200
    except Exception as e:
        app.logger.error(f"Error deleting graph {graph_id}: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/mygraphs/<graph_id>/results', methods=['POST'])
@token_required
def save_algorithm_results(current_user, graph_id):
    try:
        data = request.get_json()
        result_data = {
            'user_id': str(current_user['_id']),
            'graph_id': graph_id,
            'algorithm': data.get('algorithm'),
            'result': data.get('result'),
            'timestamp': datetime.utcnow()
        }

        # Insert the new result document into the algorithm_runs collection
        result = algorithm_runs_collection.insert_one(result_data)

        # We don't need to check modified_count for insert_one, just confirm insertion
        if result.inserted_id:
             return jsonify({'message': 'Algorithm results saved successfully', 'result_id': str(result.inserted_id)}), 201
        else:
             return jsonify({'error': 'Failed to save algorithm results'}), 500

    except Exception as e:
        app.logger.error(f"Error saving algorithm results: {str(e)}")
        return jsonify({"error": str(e)}), 500

# Activities API Routes
@app.route('/api/user/activities', methods=['GET'])
@token_required
def get_user_activities(current_user):
    try:
        activities = list(activities_collection.find(
            {'user_id': str(current_user['_id'])},
            sort=[('created_at', -1)],
            limit=10
        ))
        
        for activity in activities:
            activity['id'] = str(activity['_id'])
            activity['created_at'] = activity.get('created_at', datetime.utcnow()).isoformat()
            del activity['_id']
            
        return jsonify(activities), 200
    except Exception as e:
        app.logger.error(f"Error fetching user activities: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/user/activities', methods=['POST'])
@token_required
def create_user_activity(current_user):
    try:
        data = request.get_json()
        activity = {
            'user_id': str(current_user['_id']),
            'type': data.get('type'),
            'description': data.get('description'),
            'graph_id': data.get('graph_id'),
            'graph_name': data.get('graph_name'),
            'created_at': datetime.utcnow()
        }
        
        result = activities_collection.insert_one(activity)
        return jsonify({
            'message': 'Activity recorded successfully',
            'id': str(result.inserted_id)
        }), 201
    except Exception as e:
        app.logger.error(f"Error creating user activity: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/user/change-password', methods=['POST'])
@token_required
def change_password(current_user):
    try:
        data = request.get_json()
        
        # Verify current password
        if not bcrypt.checkpw(data['current_password'].encode('utf-8'), current_user['password']):
            return jsonify({"error": "Current password is incorrect"}), 401
        
        # Hash new password
        hashed_password = bcrypt.hashpw(data['new_password'].encode('utf-8'), bcrypt.gensalt())
        
        # Update password in database
        users_collection.update_one(
            {'_id': current_user['_id']},
            {'$set': {'password': hashed_password}}
        )
        
        app.logger.info(f"Password changed for user: {current_user['email']}")
        return jsonify({"message": "Password changed successfully"}), 200
        
    except Exception as e:
        app.logger.error(f"Password change error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/user/algorithms-run', methods=['POST'])
@token_required
def increment_algorithms_run(current_user):
    try:
        # Increment the algorithms_run counter
        result = users_collection.update_one(
            {'_id': current_user['_id']},
            {'$inc': {'algorithms_run': 1}}
        )
        
        if result.modified_count == 0:
            return jsonify({"error": "Failed to update algorithms run count"}), 500
            
        return jsonify({"message": "Algorithms run count updated successfully"}), 200
        
    except Exception as e:
        app.logger.error(f"Error updating algorithms run count: {str(e)}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000) 