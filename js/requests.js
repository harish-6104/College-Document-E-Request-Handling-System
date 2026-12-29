/* ==========================================================================
   RGCET Document E-Request System - My Requests View, Timeline & Rejection Details
   Defensive Null-Safe Implementation
   ========================================================================== */

let studentRequestsList = [];

document.addEventListener('DOMContentLoaded', () => {
  const session = Auth.requireAuth('student');
  if (!session) return;

  try {
    studentRequestsList = Storage.getRequestsByRegNo(session.user.registerNo);
    renderStudentRequests(studentRequestsList);
    initRequestsSearchFilter();

    const urlParams = new URLSearchParams(window.location.search);
    const targetId = urlParams.get('id');
    if (targetId) {
      viewStudentRequestDetails(targetId);
    }
  } catch (err) {
    console.error('Error loading Student requests:', err);
  }
});

function initRequestsSearchFilter() {
  const searchInput = document.getElementById('reqSearchInput');
  const statusFilter = document.getElementById('reqStatusFilter');

  function filterData() {
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const statusVal = statusFilter ? statusFilter.value : 'ALL';

    const filtered = studentRequestsList.filter(req => {
      if (!req) return false;
      const reqId = (req.id || '').toLowerCase();
      const docType = (req.documentType || '').toLowerCase();
      const reason = (req.reason || '').toLowerCase();
      const currentStatus = req.currentStatus || 'Pending';

      const matchesQuery =
        reqId.includes(query) ||
        docType.includes(query) ||
        reason.includes(query);

      const matchesStatus = (statusVal === 'ALL') || (currentStatus === statusVal);

      return matchesQuery && matchesStatus;
    });

    renderStudentRequests(filtered);
  }

  if (searchInput) searchInput.addEventListener('input', filterData);
  if (statusFilter) statusFilter.addEventListener('change', filterData);
}

function renderStudentRequests(requests) {
  const gridContainer = document.getElementById('myRequestsGrid');
  if (!gridContainer) return;

  if (!requests || requests.length === 0) {
    gridContainer.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem; background: white; border-radius: var(--radius-xl); border: 1px solid var(--border-color);">
        <div style="font-size: 3rem; margin-bottom: 1rem; color: var(--text-light);">📄</div>
        <h3 style="color: var(--primary-dark); margin-bottom: 0.5rem;">No Document Requests Found</h3>
        <p style="color: var(--text-muted); margin-bottom: 1.5rem;">You haven't submitted any document requests matching the filter criteria.</p>
        <a href="request.html" class="btn btn-primary">Request New Document</a>
      </div>
    `;
    return;
  }

  gridContainer.innerHTML = requests.map(req => {
    const currentStatus = req.currentStatus || 'Pending HOD Verification';
    const statusLower = currentStatus.toLowerCase();

    let badgeClass = 'badge-pending';
    if (statusLower.includes('approve') || statusLower.includes('ready')) badgeClass = 'badge-approved';
    if (statusLower.includes('reject')) badgeClass = 'badge-rejected';

    const reasonSnippet = req.reason ? (req.reason.length > 80 ? req.reason.substring(0, 80) + '...' : req.reason) : 'No reason provided';

    return `
      <div class="card card-hover slide-up" style="display: flex; flex-direction: column; justify-content: space-between;">
        <div>
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
            <span style="font-family: var(--font-heading); font-weight: 800; color: var(--primary-dark); font-size: 1.1rem;">${req.id || ''}</span>
            <span class="badge ${badgeClass}">
              <span class="badge-dot"></span> ${currentStatus}
            </span>
          </div>

          <h3 style="font-size: 1.15rem; margin-bottom: 0.5rem;">${req.documentType || 'Document'}</h3>
          <p style="font-size: 0.88rem; color: var(--text-muted); margin-bottom: 1rem; line-height: 1.4;">
            ${reasonSnippet}
          </p>
        </div>

        <div style="border-top: 1px solid var(--border-color); padding-top: 1rem; margin-top: 1rem; display: flex; align-items: center; justify-content: space-between;">
          <div style="font-size: 0.8rem; color: var(--text-muted);">
            <div><strong>Date:</strong> ${req.date || ''}</div>
            <div><strong>Delivery:</strong> ${req.deliveryMethod || 'Collect in College'}</div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="viewStudentRequestDetails('${req.id}')">View Details & Timeline</button>
        </div>
      </div>
    `;
  }).join('');
}

function viewStudentRequestDetails(reqId) {
  try {
    const req = Storage.getRequestById(reqId);
    if (!req) {
      showToast('Request details not found.', 'error');
      return;
    }

    const detailBody = document.getElementById('studentDetailBody');
    if (!detailBody) return;

    const currentStatus = req.currentStatus || 'Pending';
    const statusLower = currentStatus.toLowerCase();

    let statusNotice = '';
    if (statusLower.includes('approve') || statusLower.includes('ready')) {
      statusNotice = `
        <div style="background: var(--approved-bg); border: 1px solid var(--approved-border); padding: 1rem; border-radius: var(--radius-md); color: var(--approved-color); margin-bottom: 1.25rem; font-size: 0.9rem;">
          <strong>Approved & Document Ready!</strong> ${req.principalRemarks || 'Approved by Principal for document issuance.'}
        </div>
      `;
    } else if (statusLower.includes('reject')) {
      statusNotice = `
        <div style="background: var(--rejected-bg); border: 1px solid var(--rejected-border); padding: 1rem; border-radius: var(--radius-md); color: var(--rejected-color); margin-bottom: 1.25rem; font-size: 0.9rem;">
          <strong>Application Rejected by ${req.rejectedBy || 'Authority'}</strong><br>
          <strong>Reason:</strong> ${req.rejectionReason || 'Check remarks.'}
        </div>
      `;
    }

    const timelineHtml = (req.timeline || []).map(t => `
      <div class="timeline-step ${t.status || ''}">
        <div class="timeline-title">${t.title || 'Step'}</div>
        <div class="timeline-date">${t.date || ''}</div>
        ${t.remarks ? `<div class="timeline-remarks">${t.remarks}</div>` : ''}
      </div>
    `).join('');

    detailBody.innerHTML = `
      ${statusNotice}
      <div style="display: grid; gap: 0.85rem; font-size: 0.92rem;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span><strong>Request ID:</strong></span>
          <span style="font-weight: 700; color: var(--primary);">${req.id || ''}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span><strong>Document Type:</strong></span>
          <span>${req.documentType || ''}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span><strong>Number of Copies:</strong></span>
          <span>${req.copies || 1}</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span><strong>Current Status:</strong></span>
          <span class="badge badge-${statusLower.includes('reject') ? 'rejected' : statusLower.includes('approve') || statusLower.includes('ready') ? 'approved' : 'pending'}">${currentStatus}</span>
        </div>
        <hr style="border-top: 1px solid var(--border-color);">
        <div><strong>Reason:</strong> ${req.reason || ''}</div>
        <div><strong>Delivery Method:</strong> ${req.deliveryMethod || 'Collect in College'}</div>
        ${req.deliveryMethod === 'Postal Service' ? `<div><strong>Postal Address:</strong> ${req.postalAddress || ''}</div>` : ''}
        
        <hr style="border-top: 1px solid var(--border-color);">
        <h4 style="color: var(--primary-dark); font-size: 1rem;">Live Application Timeline</h4>
        <div class="timeline-container">
          ${timelineHtml}
        </div>
      </div>
    `;
    openModal('studentDetailModal');
  } catch (err) {
    console.error('Error viewing student request details:', err);
    showToast('Could not load request details.', 'error');
  }
}
