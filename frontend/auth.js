const API_URL = '/api';

// Signup logic
if (document.getElementById('register-form')) {
    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('reg-email').value;
        let username = document.getElementById('reg-username').value;
        if (!username) username = email; // Fallback if hidden input wasn't synced

        const userData = {
            name: document.getElementById('reg-name').value,
            username: username,
            email: email,
            password: document.getElementById('reg-password').value,
            role: document.getElementById('reg-role').value,
            department: document.getElementById('reg-dept').value,
            class: document.getElementById('reg-class').value,
            batch: document.getElementById('reg-batch').value
        };

        try {
            const res = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
            const data = await res.json();
            if (data.token) {
                alert('Signup successful! Please login.');
                window.location.href = 'index.html';
            } else {
                alert(data.msg || 'Signup failed');
            }
        } catch (err) {
            console.error(err);
        }
    });
}

// Login logic
if (document.getElementById('login-form')) {
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            
            const data = await res.json();
            
            if (res.ok && data.token) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                window.location.href = 'dashboard.html';
            } else {
                alert(`Login Failed: ${data.msg || 'Unknown error'}`);
            }
        } catch (err) {
            console.error('Login Error:', err);
            alert('Cannot connect to server. Please ensure your backend is running and environment variables are set on Vercel.');
        }
    });
}