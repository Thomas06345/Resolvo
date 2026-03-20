// --- DOM & AUTH ---
const user = JSON.parse(localStorage.getItem('user'));
const token = localStorage.getItem('token');

// Auth protection: Redirect to login if not authenticated
if (!token && !window.location.pathname.endsWith('index.html') && !window.location.pathname.endsWith('signup.html')) {
    window.location.href = 'index.html';
}

// --- DARK MODE ---
const darkModeToggle = document.getElementById('dark-mode-toggle');
const body = document.body;
const moonIcon = '<i class="fas fa-moon"></i>';
const sunIcon = '<i class="fas fa-sun"></i>';

const enableDarkMode = () => {
    body.classList.add('dark-mode');
    if (darkModeToggle) darkModeToggle.innerHTML = sunIcon;
    localStorage.setItem('theme', 'dark');
};

const disableDarkMode = () => {
    body.classList.remove('dark-mode');
    if (darkModeToggle) darkModeToggle.innerHTML = moonIcon;
    localStorage.setItem('theme', 'light');
};

// Set initial theme on page load
if (localStorage.getItem('theme') === 'dark') {
    enableDarkMode();
} else {
    disableDarkMode();
}

// Add click listener for the toggle
if (darkModeToggle) {
    darkModeToggle.addEventListener('click', () => {
        if (localStorage.getItem('theme') !== 'dark') {
            enableDarkMode();
        } else {
            disableDarkMode();
        }
    });
}

// --- MOBILE SIDEBAR ---
const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
const sidebar = document.querySelector('.sidebar');
if (mobileMenuToggle && sidebar) {
    mobileMenuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });
}


// --- UI & DATA POPULATION ---
document.addEventListener('DOMContentLoaded', () => {
    // Populate user-specific info
    if (user) {
        if (document.getElementById('welcome-msg')) {
            document.getElementById('welcome-msg').innerText = `Welcome back, ${user.name}!`;
        }
        if (document.getElementById('role-title')) {
            document.getElementById('role-title').innerText = `${user.role} Dashboard`;
        }
    }

    // Load issues on dashboard
    if (document.getElementById('issues-list')) {
        loadIssues();
    }

    // Handle issue form submission
    const issueForm = document.getElementById('issue-form');
    if (issueForm) {
        issueForm.addEventListener('submit', handleIssueSubmit);
    }
    
    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.clear();
            window.location.href = 'index.html';
        });
    }
});


// --- API & DATA FUNCTIONS ---
const API_URL = '/api';

// Load and display issues
const loadIssues = async () => {
    const list = document.getElementById('issues-list');
    if (!list) return;

    try {
        const res = await fetch(`${API_URL}/issues`, { headers: { 'x-auth-token': token } });
        const issues = await res.json();
        
        updateStats(issues);

        list.innerHTML = '';
        if (!Array.isArray(issues) || issues.length === 0) {
            list.innerHTML = '<div class="card" style="text-align: center; padding: 3rem;"><p>No issues found yet.</p></div>';
            return;
        }

        issues.forEach(issue => {
            const card = document.createElement('div');
            card.className = 'card';
            // This can be improved with a more robust card template
            card.innerHTML = `<h4>${issue.title}</h4><p>${issue.description}</p><p>Status: ${issue.status}</p>`;
            list.appendChild(card);
        });
    } catch (err) {
        console.error(err);
        list.innerHTML = '<div class="card" style="text-align: center; padding: 3rem;"><p>Could not load issues.</p></div>';
    }
};

// Update dashboard stats
const updateStats = (issues = []) => {
    const total = issues.length;
    const pending = issues.filter(i => i.status === 'Pending').length;
    const inProgress = issues.filter(i => i.status === 'In Progress').length;
    const resolved = issues.filter(i => i.status === 'Resolved').length;

    if (document.getElementById('stat-total')) document.getElementById('stat-total').innerText = total;
    if (document.getElementById('stat-pending')) document.getElementById('stat-pending').innerText = pending;
    if (document.getElementById('stat-in-progress')) document.getElementById('stat-in-progress').innerText = inProgress;
    if (document.getElementById('stat-resolved')) document.getElementById('stat-resolved').innerText = resolved;
};

// Handle new issue submission
const handleIssueSubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerText = 'Submitting...';

    const title = document.getElementById('issue-title').value;
    const category = document.getElementById('issue-category').value;
    const description = document.getElementById('issue-desc').value;

    try {
        const res = await fetch(`${API_URL}/issues`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
            body: JSON.stringify({ title, description, category })
        });
        if (res.ok) {
            alert('Issue submitted successfully!');
            window.location.href = 'dashboard.html';
        } else {
            alert('Failed to submit issue');
            btn.disabled = false;
            btn.innerText = 'Submit Issue';
        }
    } catch (err) {
        console.error(err);
        alert('An error occurred.');
        btn.disabled = false;
        btn.innerText = 'Submit Issue';
    }
};
