// Check authentication and redirect if not logged in
function checkAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login';
        return false;
    }
    return true;
}

// Fetch user profile data
async function fetchUserProfile() {
    if (!checkAuth()) return;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/user/profile', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const userData = await response.json();
        console.log('User profile:', userData); // Debug log

        if (response.ok) {
            displayUserProfile(userData);
        } else {
            showError('Failed to fetch profile data');
        }
    } catch (error) {
        console.error('Error:', error);
        showError('An error occurred while fetching profile data');
    }
}

// Display user profile data
function displayUserProfile(userData) {
    // Update profile form fields
    document.getElementById('profileName').value = userData.name;
    document.getElementById('profileEmail').value = userData.email;
    
    // Update stats
    document.getElementById('totalGraphs').textContent = userData.graph_count || '0';
    document.getElementById('algorithmsRun').textContent = userData.algorithms_run || '0';
    document.getElementById('memberSince').textContent = new Date(userData.created_at).getFullYear();
}

// Handle profile update
async function handleProfileUpdate(e) {
    e.preventDefault();
    
    if (!checkAuth()) return;

    const name = document.getElementById('profileName').value.trim();
    
    if (name.length < 3) {
        showError('Name must be at least 3 characters long');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/user/profile', {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name })
        });

        const data = await response.json();

        if (response.ok) {
            showSuccess('Profile updated successfully');
            // Update user info in localStorage
            const userInfo = JSON.parse(localStorage.getItem('userInfo'));
            userInfo.name = name;
            localStorage.setItem('userInfo', JSON.stringify(userInfo));
        } else {
            showError(data.error || 'Failed to update profile');
        }
    } catch (error) {
        console.error('Error:', error);
        showError('An error occurred while updating profile');
    }
}

// Handle password change
async function handlePasswordChange(e) {
    e.preventDefault();
    
    if (!checkAuth()) return;

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Validate passwords
    if (newPassword.length < 6) {
        showError('New password must be at least 6 characters long');
        return;
    }

    if (newPassword !== confirmPassword) {
        showError('New passwords do not match');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/user/change-password', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword
            })
        });

        const data = await response.json();

        if (response.ok) {
            showSuccess('Password changed successfully');
            // Clear password fields
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmPassword').value = '';
        } else {
            showError(data.error || 'Failed to change password');
        }
    } catch (error) {
        console.error('Error:', error);
        showError('An error occurred while changing password');
    }
}

// Show success message
function showSuccess(message) {
    const successDiv = document.getElementById('successMessage');
    if (successDiv) {
        successDiv.textContent = message;
        successDiv.style.display = 'block';
        setTimeout(() => {
            successDiv.style.display = 'none';
        }, 3000);
    }
}

// Show error message
function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 3000);
    }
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
    // Add event listeners
    const profileForm = document.getElementById('profileForm');
    const passwordForm = document.getElementById('passwordForm');
    const logoutBtn = document.querySelector('.logout');

    if (profileForm) {
        profileForm.addEventListener('submit', handleProfileUpdate);
    }

    if (passwordForm) {
        passwordForm.addEventListener('submit', handlePasswordChange);
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // Fetch user profile data
    fetchUserProfile();
}); 