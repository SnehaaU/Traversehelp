// Check authentication and redirect if not logged in
function checkAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login';
        return false;
    }
    return true;
}

// Fetch user's graphs
async function fetchGraphs() {
    if (!checkAuth()) return;

    const graphsGrid = document.getElementById('graphsGrid');
    graphsGrid.innerHTML = '<div class="loading">Loading your graphs...</div>';

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/mygraphs', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const graphs = await response.json();
        console.log('Graphs data from backend:', graphs);

        if (response.ok) {
            displayGraphs(graphs);
        } else {
            showError('Failed to fetch graphs', graphs.error || 'Unknown error');
        }
    } catch (error) {
        console.error('Error:', error);
        showError('An error occurred while fetching graphs', error.message);
    }
}

// Display graphs in the grid
function displayGraphs(graphs) {
    const graphsGrid = document.getElementById('graphsGrid');
    
    if (!graphs || graphs.length === 0) {
        graphsGrid.innerHTML = `
            <div class="empty-state">
                <h3>No Graphs Yet</h3>
                <p>Create your first graph to get started!</p>
                <a href="/graph-visualizer" class="create-graph-btn">Create New Graph</a>
            </div>
        `;
        return;
    }

    graphsGrid.innerHTML = '';
    graphs.forEach(graph => {
        const card = createGraphCard(graph);
        graphsGrid.appendChild(card);
    });
}

// Create a graph card element
function createGraphCard(graph) {
    const card = document.createElement('div');
    card.className = 'graph-card';
    
    // Get the most recent algorithm result from the new field
    const latestResult = graph.latest_algorithm_result;

    card.innerHTML = `
        <div class="graph-preview">
            <p>Nodes: ${graph.nodes ? graph.nodes.length : 0}</p>
            <p>Edges: ${graph.edges ? graph.edges.length : 0}</p>
        </div>
        <div class="graph-info">
            <h3>${graph.name}</h3>
            <p>Created: ${new Date(graph.created_at).toLocaleDateString()}</p>
            ${latestResult ? `
                <div class="algorithm-result">
                    <p><strong>${latestResult.algorithm.toUpperCase()}</strong></p>
                    <p>${latestResult.result}</p>
                    <p>Run on: ${new Date(latestResult.timestamp).toLocaleString()}</p>
                </div>
            ` : `
                <p class="no-results">No algorithm results yet</p>
            `}
        </div>
        <div class="graph-actions">
            <button class="edit-btn" onclick="editGraph('${graph.id}')">Edit</button>
            <button class="delete-btn" onclick="deleteGraph('${graph.id}')">Delete</button>
        </div>
    `;

    return card;
}

// Edit a graph
function editGraph(graphId) {
    window.location.href = `/graph-visualizer?id=${graphId}`;
}

// Delete a graph
async function deleteGraph(graphId) {
    if (!confirm('Are you sure you want to delete this graph?')) return;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/mygraphs/${graphId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            // Refresh the graphs list
            fetchGraphs();
        } else {
            const data = await response.json();
            showError(data.error || 'Failed to delete graph');
        }
    } catch (error) {
        console.error('Error:', error);
        showError('An error occurred while deleting the graph');
    }
}

// Show error message
function showError(message, details = '') {
    const graphsGrid = document.getElementById('graphsGrid');
    graphsGrid.innerHTML = `
        <div class="error-message">
            <p>${message}</p>
            ${details ? `<p style="font-size: 0.8em; color: #777;">${details}</p>` : ''}
            <button onclick="fetchGraphs()">Try Again</button>
        </div>
    `;
}

// Add logout functionality
document.querySelector('.logout').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('userInfo');
    window.location.href = '/login';
});

// Load graphs when the page loads
document.addEventListener('DOMContentLoaded', fetchGraphs); 