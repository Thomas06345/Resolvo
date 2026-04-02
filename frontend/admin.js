document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    const api = () => window.API_BASE || '/api';

    if (!user || user.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }

    // Set User Profile Info
    const initials = user.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'A';
    document.getElementById('user-avatar-initials').textContent = initials;
    document.getElementById('profile-avatar-large').textContent = initials;
    document.getElementById('user-name-display').textContent = user.name || 'Admin';
    document.getElementById('profile-name').textContent = user.name || 'System Admin';
    document.getElementById('profile-email').textContent = user.email || 'admin@resolvo.com';
    document.getElementById('welcome-msg').textContent = `Welcome back, ${user.name.split(' ')[0]}!`;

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

    // --- Logout ---
    document.getElementById('logout-btn').addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'index.html';
    });

    // --- Data Loading ---
    async function loadSectionData(section) {
        try {
            if (section === 'dashboard') loadDashboardStats();
            else if (section === 'users') loadUsers();
            else if (section === 'issues') loadIssues();
            else if (section === 'invites') loadInvites();
            else if (section === 'profile') {
                // Profile data already set from localStorage
            }
        } catch (err) {
            console.error(err);
        }
    }

    async function loadDashboardStats() {
        try {
            const res = await fetch(`${api()}/admin/stats`, { headers: { 'x-auth-token': token } });
            if (!res.ok) throw new Error('Stats request failed');
            const stats = await res.json();

            document.getElementById('admin-stat-users').textContent = stats.totalUsers ?? 0;
            document.getElementById('admin-stat-issues').textContent = stats.totalIssues ?? 0;
            document.getElementById('admin-stat-pending').textContent = stats.pendingIssues ?? 0;
            document.getElementById('admin-stat-resolved').textContent = stats.resolvedIssues ?? 0;
        } catch (e) {
            console.error(e);
        }
    }

    async function loadUsers() {
        const res = await fetch(`${api()}/admin/users`, { headers: { 'x-auth-token': token } });
        const users = await res.json();
        const tbody = document.getElementById('users-table-body');
        tbody.innerHTML = users.map(u => `
            <tr>
                <td>
                    <div style="font-weight:600;">${u.name}</div>
                    <div style="font-size:0.75rem; color:var(--text-secondary);">${u.email}</div>
                </td>
                <td><span class="badge badge-${u.role}">${u.role}</span></td>
                <td>${u.department || '-'}</td>
                <td>${u.section || '-'}</td>
                <td>${u.batch || '-'}</td>
                <td><code>${u.inviteCode || 'N/A'}</code></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-secondary btn-sm" onclick="showEditUserModal('${u._id}', '${u.name}', '${u.department || ''}', '${u.section || ''}', '${u.batch || ''}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="deleteUser('${u._id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Filters for Issues
    let allIssues = [];
    const FILTER_TO_ADMIN = '__to_admin__';
    const filterDept = document.getElementById('filter-dept');
    const filterStatus = document.getElementById('filter-status');

    [filterDept, filterStatus].forEach(filter => {
        filter.addEventListener('change', () => renderIssues(allIssues));
    });

    async function loadIssues() {
        const res = await fetch(`${api()}/admin/issues`, { headers: { 'x-auth-token': token } });
        allIssues = await res.json();
        renderIssues(allIssues);
    }

    function renderIssues(issues) {
        const dept = filterDept.value;
        const status = filterStatus.value;

        const filtered = issues.filter(i => {
            if (dept !== '' && i.department !== dept) return false;
            if (status === FILTER_TO_ADMIN) {
                return Number(i.escalationLevel || 0) >= 3 && i.status !== 'Deleted';
            }
            if (status === '') return true;
            return i.status === status;
        });

        const allowStatusUpdate = filterStatus.value === FILTER_TO_ADMIN;

        const tbody = document.getElementById('issues-table-body');
        tbody.innerHTML = filtered.map(i => {
            const creator = i.createdBy || {};
            const classLabel = `${i.department || creator.department || 'N/A'}-${i.section || creator.section || 'N/A'}-${i.batch || creator.batch || 'N/A'}`;
            const anonymousId = `Anonymous (${classLabel})`;
            const statusBadge = (i.status || '').toLowerCase().replace(/ /g, '-');
            const updateStatusBtn = allowStatusUpdate
                ? `<button type="button" class="btn btn-secondary btn-sm" onclick="showIssueStatusModal('${i._id}')" title="Update status">
                        <i class="fas fa-sync"></i><span> Update status</span>
                    </button>`
                : '';
            
            return `
                <tr>
                    <td>
                        <div style="font-weight:600;">${i.title}</div>
                    </td>
                    <td><span style="font-size:0.85rem; color:var(--text-secondary); font-style: italic;">${anonymousId}</span></td>
                    <td>${i.category}</td>
                    <td>${i.department || creator.department || '-'}</td>
                    <td>${i.section || creator.section || '-'}</td>
                    <td>${i.batch || creator.batch || '-'}</td>
                    <td><span class="badge badge-${statusBadge}">${i.status}</span></td>
                    <td class="actions-col">
                        <div class="action-buttons">
                            ${updateStatusBtn}
                            <button type="button" class="btn btn-danger btn-sm" onclick="deleteIssue('${i._id}')" title="Remove issue">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function loadInvites() {
        const res = await fetch(`${api()}/admin/invite-codes`, { headers: { 'x-auth-token': token } });
        const invites = await res.json();
        const tbody = document.getElementById('invites-table-body');
        tbody.innerHTML = invites.map(i => `
            <tr>
                <td><code>${i.code}</code></td>
                <td><span class="badge badge-${i.role}">${i.role}</span></td>
                <td>${i.department || 'Master'} ${i.section || ''} ${i.batch || ''}</td>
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
        if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            const res = await fetch(`${api()}/admin/users/${id}`, { method: 'DELETE', headers: { 'x-auth-token': token } });
            if (res.ok) loadUsers();
            else alert('Failed to delete user');
        }
    };

    window.deleteIssue = async (id) => {
        if (confirm('Remove this issue? Students will see it as Deleted.')) {
            const res = await fetch(`${api()}/admin/issues/${id}`, { method: 'DELETE', headers: { 'x-auth-token': token } });
            if (res.ok) {
                loadIssues();
                loadDashboardStats();
            } else alert('Failed to delete issue');
        }
    };

    window.deleteInvite = async (id) => {
        if (confirm('Delete this invite code?')) {
            const res = await fetch(`${api()}/admin/invite-codes/${id}`, { method: 'DELETE', headers: { 'x-auth-token': token } });
            if (res.ok) loadInvites();
            else alert('Failed to delete invite code');
        }
    };

    // --- Edit User Modal ---
    window.showEditUserModal = (id, name, dept, section, batch) => {
        document.getElementById('edit-user-id').value = id;
        document.getElementById('edit-user-name').value = name;
        document.getElementById('edit-user-dept').value = dept;
        document.getElementById('edit-user-section').value = section;
        document.getElementById('edit-user-batch').value = batch;
        document.getElementById('edit-user-modal').classList.add('active');
    };

    window.hideEditUserModal = () => document.getElementById('edit-user-modal').classList.remove('active');

    document.getElementById('edit-user-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('edit-user-id').value;
        const data = {
            name: document.getElementById('edit-user-name').value,
            department: document.getElementById('edit-user-dept').value,
            section: document.getElementById('edit-user-section').value,
            batch: document.getElementById('edit-user-batch').value
        };

        const res = await fetch(`${api()}/admin/users/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            hideEditUserModal();
            loadUsers();
        } else {
            const err = await res.json();
            alert(err.msg || 'Failed to update user');
        }
    });

    // --- Issue Status Modal ---
    window.showIssueStatusModal = (id) => {
        const issue = allIssues.find(x => x._id === id);
        if (!issue) return;
        document.getElementById('update-issue-id').value = id;
        const sel = document.getElementById('update-issue-status');
        const opts = [...sel.options].map(o => o.value);
        sel.value = opts.includes(issue.status) ? issue.status : 'Pending';
        document.getElementById('issue-status-modal').classList.add('active');
    };

    window.hideIssueStatusModal = () => document.getElementById('issue-status-modal').classList.remove('active');

    document.getElementById('issue-status-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('update-issue-id').value;
        const status = document.getElementById('update-issue-status').value;

        const res = await fetch(`${api()}/admin/issues/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
            body: JSON.stringify({ status })
        });

        if (res.ok) {
            hideIssueStatusModal();
            loadIssues();
            loadDashboardStats();
        } else {
            const err = await res.json();
            alert(err.msg || 'Failed to update status');
        }
    });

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

        const res = await fetch(`${api()}/admin/invite-codes`, {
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