/* ==========================================================================
   RGCET Document E-Request System - Student Dashboard Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const session = Auth.requireAuth('student');
  if (!session) return;

  renderStudentInfo(session.user);
  renderDashboardStats(session.user.registerNo);
  renderRecentRequests(session.user.registerNo);
});

function renderStudentInfo(user) {
  const welcomeName = document.getElementById('welcomeName');
  const studentRegNo = document.getElementById('studentRegNo');
  const studentDept = document.getElementById('studentDept');

  if (welcomeName) welcomeName.textContent = user.fullName;
  if (studentRegNo) studentRegNo.textContent = user.registerNo;
  if (studentDept) studentDept.textContent = `${user.department} (${user.batch})`;
}

function renderDashboardStats(regNo) {
  const requests = Storage.getRequestsByRegNo(regNo);

  const total = requests.length;
  const pending = requests.filter(r => {
    const s = (r.currentStatus || r.status || '').toLowerCase();
    return s.includes('pending') || s.includes('forwarded');
  }).length;

  const approved = requests.filter(r => {
    const s = (r.currentStatus || r.status || '').toLowerCase();
    return s.includes('approve') || s.includes('ready');
  }).length;

  const rejected = requests.filter(r => {
    const s = (r.currentStatus || r.status || '').toLowerCase();
    return s.includes('reject');
  }).length;

  const totalEl = document.getElementById('statTotal');
  const pendingEl = document.getElementById('statPending');
  const approvedEl = document.getElementById('statApproved');
  const rejectedEl = document.getElementById('statRejected');

  if (totalEl) totalEl.textContent = total;
  if (pendingEl) pendingEl.textContent = pending;
  if (approvedEl) approvedEl.textContent = approved;
  if (rejectedEl) rejectedEl.textContent = rejected;
}

function renderRecentRequests(regNo) {
  const requests = Storage.getRequestsByRegNo(regNo);
  const recentTable = document.getElementById('recentRequestsTable');
  if (!recentTable) return;

  if (requests.length === 0) {
    recentTable.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
          No requests submitted yet. Click <strong>"Request New Document"</strong> to start.
        </td>
      </tr>
    `;
    return;
  }

  const recentList = requests.slice(0, 5); // top 5
  recentTable.innerHTML = recentList.map(req => {
    const currentStatus = req.currentStatus || req.status || 'Pending HOD Verification';
    const statusLower = currentStatus.toLowerCase();

    let badgeClass = 'badge-pending';
    if (statusLower.includes('approve') || statusLower.includes('ready')) badgeClass = 'badge-approved';
    if (statusLower.includes('reject')) badgeClass = 'badge-rejected';

    return `
      <tr>
        <td><strong>${req.id || ''}</strong></td>
        <td>${req.documentType || 'Document'}</td>
        <td>${req.date || ''}</td>
        <td>
          <span class="badge ${badgeClass}">
            <span class="badge-dot"></span> ${currentStatus}
          </span>
        </td>
        <td>
          <a href="requests.html?id=${req.id}" class="btn btn-secondary btn-sm">View Details</a>
        </td>
      </tr>
    `;
  }).join('');
}
