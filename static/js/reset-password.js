document.getElementById('resetPasswordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const new_password = document.getElementById('new_password').value;
    const confirm_password = document.getElementById('confirm_password').value;
    
    // Get token from URL
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (!token) {
        alert('Invalid reset link');
        window.location.href = '/login';
        return;
    }
    
    if (new_password !== confirm_password) {
        alert('Passwords do not match');
        return;
    }
    
    try {
        const response = await fetch('/api/user/reset-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                token,
                new_password
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Password has been reset successfully');
            window.location.href = '/login';
        } else {
            alert(data.error || 'Failed to reset password');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while resetting your password');
    }
}); 