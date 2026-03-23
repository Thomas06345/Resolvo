document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');

    if (!user || user.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }

    // --- Navigation ---
    const menuItems = document.querySelectorAll('.sidebar-menu .menu-item[data-section]');
    const sections = document.querySelectorAll('.admin-section');

    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSection = item.getAttribute('data-section');
            
            menuItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');

            sections.forEach(s => s.classList.add('hidden'));
            document.getElementById(`${targetSection}-section`).classList.remove('hidden');
            
            document.getElementById('section-title').textContent = 
                targetSection.charAt(0).toUpperCase() + targetSection.slice(1) + ' Management';
            
            loadSectionData(targetSection);
        });
    });

    // --- Data Loading ---
    async function loadSectionData(section) {
        try {
            if (section === 'dashboard') loadDashboardStats();
            else if (section === 'users') loadUsers();
            else if (section === 'issues') loadIssues();
            else if (section === 'invites') loadInvites();
        } catch (err) {
            console.error(err);
        }
    }

    async function loadDashboardStats() {
        const [usersRes, issuesRes, invitesRes] = await Promise.all([
            fetch('/api/admin/users', { headers: { 'x-auth-token': token } }),
            fetch('/api/admin/issues', { headers: { 'x-auth-token': token } }),
            fetch('/api/admin/invite-codes', { headers: { 'x-auth-token': token } })
        ]);

        const users = await usersRes.json();
        const issues = await issuesRes.json();
        const invites = await invitesRes.json();

        document.getElementById('admin-stat-users').textContent = users.length;
        document.getElementById('admin-stat-issues').textContent = issues.length;
        document.getElementById('admin-stat-invites').textContent = invites.filter(i => !i.isUsed).length;
    }

    async function loadUsers() {
        const res = await fetch('/api/admin/users', { headers: { 'x-auth-token': token } });
        const users = await res.json();
        const tbody = document.getElementById('users-table-body');
        tbody.innerHTML = users.map(u => `
            <tr>
                <td>${u.name}</td>
                <td>${u.email}</td>
                <td><span class="badge badge-${u.role}">${u.role}</span></td>
                <td>${u.department || '-'} ${u.section || ''}</td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="deleteUser('${u._id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    async function loadIssues() {
        const res = await fetch('/api/admin/issues', { headers: { 'x-auth-token': token } });
        const issues = await res.json();
        const tbody = document.getElementById('issues-table-body');
        tbody.innerHTML = issues.map(i => `
            <tr>
                <td>${i.title}</td>
                <td>
                    <div style="font-weight:600;">${i.createdBy ? i.createdBy.name : 'Unknown'}</div>
                    <div style="font-size:0.75rem; color:var(--text-secondary);">${i.department || ''} ${i.section || ''}</div>
                </td>
                <td><span class="badge badge-${i.status.toLowerCase().replace(' ', '-')}">${i.status}</span></td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="deleteIssue('${i._id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    async function loadInvites() {
        const res = await fetch('/api/admin/invite-codes', { headers: { 'x-auth-token': token } });
        const invites = await res.json();
        const tbody = document.getElementById('invites-table-body');
        tbody.innerHTML = invites.map(i => `
            <tr>
                <td><code>${i.code}</code></td>
                <td>${i.role}</td>
                <td>${i.department} ${i.section || ''}</td>
                <td><span class="badge ${i.isUsed ? 'badge-resolved' : 'badge-pending'}">${i.isUsed ? 'Used' : 'Active'}</span></td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="deleteInvite('${i._id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    // --- Actions ---
    window.deleteUser = async (id) => {
        if (confirm('Delete this user?')) {
            await fetch(`/api/admin/users/${id}`, { method: 'DELETE', headers: { 'x-auth-token': token } });
            loadUsers();
        }
    };

    window.deleteIssue = async (id) => {
        if (confirm('Delete this issue?')) {
            await fetch(`/api/admin/issues/${id}`, { method: 'DELETE', headers: { 'x-auth-token': token } });
            loadIssues();
        }
    };

    window.deleteInvite = async (id) => {
        if (confirm('Delete this code?')) {
            await fetch(`/api/admin/invite-codes/${id}`, { method: 'DELETE', headers: { 'x-auth-token': token } });
            loadInvites();
        }
    };

    // --- Invite Modal Logic ---
    window.showInviteModal = () => document.getElementById('invite-modal').classList.add('active');
    window.hideInviteModal = () => document.getElementById('invite-modal').classList.remove('active');
    window.toggleInviteFields = () => {
        const role = document.getElementById('invite-role').value;
        const facultyFields = document.getElementById('faculty-fields');
        facultyFields.style.display = (role === 'faculty' || role === 'student') ? 'block' : 'none';
    };

    document.getElementById('invite-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = {
            role: document.getElementById('invite-role').value,
            department: document.getElementById('invite-dept').value,
            section: document.getElementById('invite-section').value,
            batch: document.getElementById('invite-batch').value
        };

        const res = await fetch('/api/admin/invite-codes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            hideInviteModal();
            loadInvites();
        } else {
            const err = await res.json();
            alert(err.msg);
        }
    });

    // Initial Load
    loadDashboardStats();
});
