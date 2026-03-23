const API_URL = window.API_BASE;

// Signup logic
if (document.getElementById('register-form')) {
    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('reg-email').value;
        const username = email; 

        const userData = {
            name: document.getElementById('reg-name').value,
            email: email,
            password: document.getElementById('reg-password').value,
            role: document.getElementById('reg-role').value,
            department: document.getElementById('reg-dept').value,
            section: document.getElementById('reg-section').value,
            batch: document.getElementById('reg-batch').value,
            inviteCode: document.getElementById('reg-invite').value
        };

        try {
            console.log('Sending registration request to:', `${API_URL}/auth/register`);
            const res = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
            
            let data;
            const contentType = res.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await res.json();
            } else {
                const text = await res.text();
                data = { msg: text };
            }

            if (res.ok) {
                alert('Signup successful! Please login.');
                window.location.href = 'index.html';
            } else {
                alert(`Signup failed: ${data.msg || 'Please try again'}`);
            }
        } catch (err) {
            console.error('Registration error:', err);
            alert(`Connection Error: ${err.message}. Please check your internet or try again in a few seconds.`);
        }
    });
}

// Login logic
if (document.getElementById('login-form')) {
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const inviteCodeInput = document.getElementById('login-invite');
        const inviteCode = inviteCodeInput ? inviteCodeInput.value : '';

        try {
            console.log('Sending login request to:', `${API_URL}/auth/login`);
            const res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, inviteCode })
            });
            
            const data = await res.json();
            
            if (res.ok && data.token) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                // Role-based redirection
                const role = data.user.role.toLowerCase();
                if (role === 'student') {
                    window.location.href = 'student-dashboard.html';
                } else if (role === 'faculty') {
                    window.location.href = 'faculty-dashboard.html';
                } else if (role === 'hod') {
                    window.location.href = 'hod-dashboard.html';
                } else if (role === 'admin') {
                    window.location.href = 'admin-dashboard.html';
                } else {
                    window.location.href = 'dashboard.html';
                }
            } else {
                alert(`Login Failed: ${data.msg || 'Invalid email or password'}`);
            }
        } catch (err) {
            console.error('Login Error:', err);
            alert('Connection Error: Could not reach the server. Please check your connection.');
        }
    });
}