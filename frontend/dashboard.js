// --- DOM & AUTH ---
const user = JSON.parse(localStorage.getItem('user'));
const token = localStorage.getItem('token');
const API_URL = '/api';

// Auth protection: Redirect to login if not authenticated
if (!token && !window.location.pathname.endsWith('index.html') && !window.location.pathname.endsWith('signup.html')) {
    window.location.href = 'index.html';
}

// --- UI INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initSidebar();
    populateUserInfo();
    
    // Page specific loads
    if (document.getElementById('issues-list')) {
        loadIssues();
    }

    // Event Listeners
    const issueForm = document.getElementById('issue-form');
    if (issueForm) {
        issueForm.addEventListener('submit', handleIssueSubmit);
        
        // Add file selection listener for preview/visual feedback
        const fileInput = document.getElementById('issue-proof');
        if (fileInput) {
            fileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    console.log(`File selected: ${file.name}`);
                    // Could add a small preview here if desired
                }
            });
        }
    }
    
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.clear();
            window.location.href = 'index.html';
        });
    }
});

// --- THEME & SIDEBAR ---
const initTheme = () => {
    const body = document.body;
    const toggle = document.getElementById('dark-mode-toggle');
    const savedTheme = localStorage.getItem('theme') || 'light';
    
    if (savedTheme === 'dark') {
        body.classList.add('dark-mode');
        if (toggle) toggle.innerHTML = '<i class="fas fa-sun"></i>';
    }

    if (toggle) {
        toggle.addEventListener('click', () => {
            const isDark = body.classList.toggle('dark-mode');
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
            toggle.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
        });
    }
};

const initSidebar = () => {
    const toggle = document.querySelector('.sidebar-toggle');
    const sidebar = document.querySelector('.sidebar');
    if (toggle && sidebar) {
        toggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
        
        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 1024 && 
                !sidebar.contains(e.target) && 
                !toggle.contains(e.target) && 
                sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
            }
        });
    }
};

const populateUserInfo = () => {
    if (!user) return;
    
    // Header displays
    const nameDisplay = document.getElementById('user-name-display');
    const nameDisplayHeader = document.getElementById('user-name-display-header');
    const roleDisplay = document.getElementById('user-role-display');
    const roleDisplayHeader = document.getElementById('user-role-display-header');
    const initialsDisplay = document.getElementById('user-avatar-initials');
    const initialsDisplayHeader = document.getElementById('user-avatar-initials-header');
    const welcomeMsg = document.getElementById('welcome-msg');
    const roleTitle = document.getElementById('role-title');

    const initials = user.name ? user.name.charAt(0).toUpperCase() : 'U';

    if (nameDisplay) nameDisplay.textContent = user.name;
    if (nameDisplayHeader) nameDisplayHeader.textContent = user.name;
    if (roleDisplay) roleDisplay.textContent = user.role;
    if (roleDisplayHeader) roleDisplayHeader.textContent = user.role;
    if (initialsDisplay) initialsDisplay.textContent = initials;
    if (initialsDisplayHeader) initialsDisplayHeader.textContent = initials;
    if (welcomeMsg) welcomeMsg.textContent = `Welcome back, ${user.name.split(' ')[0]}!`;
    if (roleTitle) roleTitle.textContent = `${user.role} Dashboard`;
};

// --- API FUNCTIONS ---
const loadIssues = async () => {
    const list = document.getElementById('issues-list');
    if (!list) return;

    try {
        const res = await fetch(`${API_URL}/issues`, { headers: { 'x-auth-token': token } });
        const issues = await res.json();
        
        updateStats(issues);

        list.innerHTML = '';
        if (!Array.isArray(issues) || issues.length === 0) {
            list.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>No issues found in your workspace yet.</p>
                </div>
            `;
            return;
        }

        // Show top 5 recent issues on dashboard
        const recentIssues = issues.slice(0, 5);
        
        recentIssues.forEach(issue => {
            const statusClass = issue.status.toLowerCase().replace(' ', '-');
            const row = document.createElement('div');
            row.className = 'issue-row';
            row.innerHTML = `
                <div class="issue-icon">
                    <i class="fas fa-file-alt"></i>
                </div>
                <div class="issue-content">
                    <h4>${issue.title}</h4>
                    <div class="issue-meta">
                        <span><i class="fas fa-tag"></i> ${issue.category}</span>
                        <span><i class="fas fa-user"></i> ${issue.createdBy.name}</span>
                    </div>
                </div>
                <div>
                    <span class="badge badge-${statusClass}">${issue.status}</span>
                </div>
                <div class="issue-time">
                    ${new Date(issue.createdAt).toLocaleDateString()}
                </div>
            `;
            list.appendChild(row);
        });
    } catch (err) {
        console.error('Failed to load issues:', err);
        list.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Could not load issues at this time.</p></div>';
    }
};

const updateStats = (issues = []) => {
    const stats = {
        total: issues.length,
        pending: issues.filter(i => i.status === 'Pending').length,
        inProgress: issues.filter(i => i.status === 'In Progress').length,
        resolved: issues.filter(i => i.status === 'Resolved').length
    };

    if (document.getElementById('stat-total')) document.getElementById('stat-total').innerText = stats.total;
    if (document.getElementById('stat-pending')) document.getElementById('stat-pending').innerText = stats.pending;
    if (document.getElementById('stat-in-progress')) document.getElementById('stat-in-progress').innerText = stats.inProgress;
    if (document.getElementById('stat-resolved')) document.getElementById('stat-resolved').innerText = stats.resolved;
};

const handleIssueSubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

    const title = document.getElementById('issue-title').value;
    const category = document.getElementById('issue-category').value;
    const description = document.getElementById('issue-desc').value;
    const proofFile = document.getElementById('issue-proof') ? document.getElementById('issue-proof').files[0] : null;

    try {
        // Prepare data. If there is a file, use FormData.
        // Otherwise use JSON (backward compatibility)
        let body;
        let headers = { 'x-auth-token': token };

        if (proofFile) {
            body = new FormData();
            body.append('title', title);
            body.append('category', category);
            body.append('description', description);
            body.append('proof', proofFile);
            // No 'Content-Type' header here, fetch will set it for FormData
        } else {
            body = JSON.stringify({ title, description, category });
            headers['Content-Type'] = 'application/json';
        }

        const res = await fetch(`${API_URL}/issues`, {
            method: 'POST',
            headers,
            body
        });
        
        if (res.ok) {
            window.location.href = 'dashboard.html';
        } else {
            const data = await res.json();
            alert(data.msg || 'Failed to submit issue');
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    } catch (err) {
        console.error('Submission error:', err);
        alert('A network error occurred. Please try again.');
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
};
