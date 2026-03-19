const API_URL = 'http://localhost:5000/api';

const user = JSON.parse(localStorage.getItem('user'));
const token = localStorage.getItem('token');

if (!token && !window.location.pathname.endsWith('index.html') && !window.location.pathname.endsWith('signup.html')) {
    window.location.href = 'index.html';
}

if (user) {
    if (document.getElementById('welcome-msg')) {
        document.getElementById('welcome-msg').innerText = `Welcome, ${user.name} (${user.role})`;
    }
    if (user.role === 'Student' && document.getElementById('submit-link')) {
        document.getElementById('submit-link').style.display = 'inline-block';
    }
}

// Load issues for dashboard
const loadIssues = async () => {
    const list = document.getElementById('issues-list');
    if (!list) return;

    try {
        const res = await fetch(`${API_URL}/issues`, {
            headers: { 'x-auth-token': token }
        });
        const issues = await res.json();
        list.innerHTML = '';

        if (!Array.isArray(issues) || issues.length === 0) {
            list.innerHTML = '<p>No issues found.</p>';
            return;
        }

        issues.forEach(issue => {
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
                <h4>${issue.title} <small>(${issue.category})</small></h4>
                <p>${issue.description}</p>
                <p>Status: <span class="status ${issue.status.replace(' ', '-').toLowerCase()}">${issue.status}</span></p>
                <p>Submitted by: ${issue.createdBy ? issue.createdBy.name : 'Unknown'}</p>
                <div class="actions">
                    ${user.role !== 'Student' && issue.status !== 'Resolved' ? `
                        <button onclick="resolveIssue('${issue._id}')">Resolve</button>
                        <button onclick="escalateIssue('${issue._id}')">Escalate</button>
                    ` : ''}
                </div>
            `;
            list.appendChild(card);
        });
    } catch (err) {
        console.error(err);
    }
};

if (document.getElementById('issues-list')) {
    loadIssues();
}

// Submit issue
if (document.getElementById('issue-form')) {
    document.getElementById('issue-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('issue-title').value;
        const category = document.getElementById('issue-category').value;
        const description = document.getElementById('issue-desc').value;

        try {
            const res = await fetch(`${API_URL}/issues`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-auth-token': token
                },
                body: JSON.stringify({ title, description, category })
            });
            if (res.ok) {
                alert('Issue submitted successfully!');
                window.location.href = 'dashboard.html';
            } else {
                alert('Failed to submit issue');
            }
        } catch (err) {
            console.error(err);
        }
    });
}

// Global functions for buttons
window.resolveIssue = async (id) => {
    try {
        const res = await fetch(`${API_URL}/issues/resolve/${id}`, {
            method: 'PUT',
            headers: { 'x-auth-token': token }
        });
        if (res.ok) loadIssues();
    } catch (err) {
        console.error(err);
    }
};

window.escalateIssue = async (id) => {
    try {
        const res = await fetch(`${API_URL}/issues/escalate/${id}`, {
            method: 'PUT',
            headers: { 'x-auth-token': token }
        });
        if (res.ok) loadIssues();
        else {
            const data = await res.json();
            alert(data.msg || 'Escalation failed');
        }
    } catch (err) {
        console.error(err);
    }
};

if (document.getElementById('logout-btn')) {
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.clear();
        window.location.href = 'index.html';
    });
}