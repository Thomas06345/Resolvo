const API_URL = 'http://localhost:5000/api';

// Handle login/register UI toggle
if (document.getElementById('show-register')) {
    document.getElementById('show-register').addEventListener('click', () => {
        document.getElementById('login-section').style.display = 'none';
        document.getElementById('register-section').style.display = 'block';
    });
}

if (document.getElementById('show-login')) {
    document.getElementById('show-login').addEventListener('click', () => {
        document.getElementById('login-section').style.display = 'block';
        document.getElementById('register-section').style.display = 'none';
    });
}

// Registration logic
if (document.getElementById('register-form')) {
    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const userData = {
            name: document.getElementById('reg-name').value,
            email: document.getElementById('reg-email').value,
            password: document.getElementById('reg-password').value,
            structuredId: document.getElementById('reg-id').value,
            department: document.getElementById('reg-dept').value,
            section: document.getElementById('reg-section').value,
            role: document.getElementById('reg-role').value
        };

        try {
            const res = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
            const data = await res.json();
            if (data.token) {
                // Instead of location.reload(), redirect or update UI
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                window.location.href = 'dashboard.html';
            } else {
                alert(data.msg || 'Registration failed');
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
            if (res.ok) {
                // Handle login success
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                window.location.href = 'dashboard.html';
            } else {
                alert(data.msg || 'Login failed');
            }
        } catch (err) {
            console.error(err);
        }
    });
}

// Dashboard logic
if (window.location.pathname.endsWith('dashboard.html')) {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');

    if (!token) {
        window.location.href = 'index.html';
    }

    document.getElementById('welcome-msg').innerText = `Welcome, ${user.name} (${user.role})`;

    if (user.role === 'Student') {
        document.getElementById('student-actions').style.display = 'block';
    }

    // Load issues
    const loadIssues = async () => {
        try {
            const res = await fetch(`${API_URL}/issues`, {
                headers: { 'x-auth-token': token }
            });
            const issues = await res.json();
            const list = document.getElementById('issues-list');
            list.innerHTML = '';

            issues.forEach(issue => {
                const card = document.createElement('div');
                card.className = 'card';
                card.innerHTML = `
                    <h4>${issue.title}</h4>
                    <p>${issue.description}</p>
                    <p>Status: <span class="status ${issue.status.toLowerCase()}">${issue.status}</span></p>
                    <p>Assigned to: ${issue.assignedTo ? issue.assignedTo.name : 'Not assigned'}</p>
                    ${user.role !== 'Student' && issue.status !== 'Resolved' ? `
                        <button onclick="resolveIssue('${issue._id}')">Resolve</button>
                        <button onclick="escalateIssue('${issue._id}')">Escalate</button>
                    ` : ''}
                `;
                list.appendChild(card);
            });
        } catch (err) {
            console.error(err);
        }
    };

    loadIssues();

    // Submit issue
    if (document.getElementById('issue-form')) {
        document.getElementById('issue-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('issue-title').value;
            const description = document.getElementById('issue-desc').value;

            try {
                await fetch(`${API_URL}/issues`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-auth-token': token
                    },
                    body: JSON.stringify({ title, description })
                });
                alert('Issue submitted!');
                loadIssues();
            } catch (err) {
                console.error(err);
            }
        });
    }

    // Global functions for buttons
    window.resolveIssue = async (id) => {
        try {
            await fetch(`${API_URL}/issues/resolve/${id}`, {
                method: 'PUT',
                headers: { 'x-auth-token': token }
            });
            loadIssues();
        } catch (err) {
            console.error(err);
        }
    };

    window.escalateIssue = async (id) => {
        try {
            await fetch(`${API_URL}/issues/escalate/${id}`, {
                method: 'PUT',
                headers: { 'x-auth-token': token }
            });
            loadIssues();
        } catch (err) {
            console.error(err);
        }
    };

    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.clear();
        window.location.href = 'index.html';
    });
}