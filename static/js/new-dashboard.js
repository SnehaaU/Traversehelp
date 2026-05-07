async function fetchUserData() {
    try {
        const token = localStorage.getItem('token');

        if (!token) {
            alert("Please login first.");
            window.location.href = '/login';
            return;
        }

        const response = await fetch('/api/user/profile', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        console.log('User data:', data); // Debug log

        if (response.ok) {
            displayUserData(data);
            fetchUserActivities();
            fetchRecentGraphs();
        } else {
            alert(data.error || 'Failed to fetch user data');
            window.location.href = '/login';
        }
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while fetching user data');
        window.location.href = '/login';
    }
}

async function fetchUserActivities() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/user/activities', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const activities = await response.json();
        console.log('Activities:', activities); // Debug log

        if (response.ok) {
            displayActivities(activities);
        } else {
            console.error('Failed to fetch activities:', activities.error);
        }
    } catch (error) {
        console.error('Error fetching activities:', error);
    }
}

async function fetchRecentGraphs() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/mygraphs/recent', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const graphs = await response.json();
        console.log('Recent graphs:', graphs); // Debug log

        if (response.ok) {
            displayRecentGraphs(graphs);
        } else {
            console.error('Failed to fetch recent graphs:', graphs.error);
        }
    } catch (error) {
        console.error('Error fetching recent graphs:', error);
    }
}

function displayActivities(activities) {
    const activityList = document.querySelector('.activity-list');
    if (!activityList) return;

    // Clear existing activities
    activityList.innerHTML = '';

    if (activities.length === 0) {
        activityList.innerHTML = '<li>No recent activities</li>';
        return;
    }

    activities.forEach(activity => {
        const li = document.createElement('li');
        
        // Set icon based on activity type
        let icon = '▶️';
        if (activity.type === 'create_graph') icon = '➕';
        else if (activity.type === 'update_graph') icon = '💾';
        else if (activity.type === 'delete_graph') icon = '🗑️';
        
        // Format the timestamp
        const date = new Date(activity.created_at);
        const timeAgo = getTimeAgo(date);
        
        li.innerHTML = `
            <span class="icon">${icon}</span>
            <div>
                <strong>${activity.description}</strong>
                <p>${activity.graph_name ? `"${activity.graph_name}"` : ''} - ${timeAgo}</p>
            </div>
        `;
        
        activityList.appendChild(li);
    });
}

function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + ' years ago';
    
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + ' months ago';
    
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + ' days ago';
    
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + ' hours ago';
    
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + ' minutes ago';
    
    return Math.floor(seconds) + ' seconds ago';
}

function displayUserData(userData) {
    const userInfoElement = document.getElementById('userInfo');
    if (userInfoElement) {
        // Check if this is a new registration
        const isNewUser = localStorage.getItem('is_new_user') === 'true';
        
        if (isNewUser) {
            userInfoElement.textContent = `Welcome, ${userData.name}!`;
            // Clear the flag after using it
            localStorage.removeItem('is_new_user');
        } else {
            userInfoElement.textContent = `Welcome back, ${userData.name}!`;
        }
    }

    // Update stats (assuming static HTML structure)
    const statCards = document.querySelectorAll('.stat-card');
    if (statCards.length >= 3) {
        statCards[0].querySelector('h3').textContent = userData.graph_count || '0';
        statCards[1].querySelector('h3').textContent = userData.algorithms_run || '0';
        statCards[2].querySelector('h3').textContent = new Date(userData.created_at).getFullYear();
    }
}

function displayRecentGraphs(graphs) {
    const graphGrid = document.querySelector('.graph-grid');
    if (!graphGrid) return;

    // Clear existing graphs
    graphGrid.innerHTML = '';

    if (graphs.length === 0) {
        graphGrid.innerHTML = '<p>No graphs created yet</p>';
        return;
    }

    graphs.forEach(graph => {
        const graphCard = document.createElement('div');
        graphCard.className = 'graph-card';
        
        const date = new Date(graph.created_at);
        const formattedDate = date.toLocaleDateString();
        
        // Get the most recent algorithm result if any
        const latestResult = graph.algorithm_results && graph.algorithm_results.length > 0 
            ? graph.algorithm_results[0]  // Get the first result since they're sorted in descending order
            : null;
        
        graphCard.innerHTML = `
            <div class="graph-info">
                <h4>${graph.name}</h4>
                <p>Created: ${formattedDate}</p>
                ${latestResult ? `
                    <div class="algorithm-result">
                        <p><strong>Last Algorithm:</strong> ${latestResult.algorithm.toUpperCase()}</p>
                        <p><strong>Result:</strong> ${latestResult.result}</p>
                        <p><strong>Run at:</strong> ${new Date(latestResult.timestamp).toLocaleString()}</p>
                    </div>
                ` : '<p class="no-results">No algorithm results yet</p>'}
            </div>
            <div class="graph-actions">
                <a href="/graph-visualizer?id=${graph.id}" class="btn-view">View Graph</a>
            </div>
        `;
        
        graphGrid.appendChild(graphCard);
    });
}

// Handle logout
function handleLogout(e) {
    e.preventDefault();
    e.stopPropagation();
    console.log('Logout clicked');
    
    // Clear all auth data
    localStorage.clear();
    
    // Force redirect to login
    window.location.href = '/login';
}

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
    // Add logout event listener
    const logoutBtn = document.querySelector('.logout');
    console.log('Logout button:', logoutBtn); // Debug log
    
    if (logoutBtn) {
        // Remove any existing event listeners
        logoutBtn.replaceWith(logoutBtn.cloneNode(true));
        // Get the fresh reference
        const freshLogoutBtn = document.querySelector('.logout');
        // Add the event listener
        freshLogoutBtn.addEventListener('click', handleLogout);
    } else {
        console.error('Logout button not found!');
    }

    // Fetch user data
    fetchUserData();
}); 