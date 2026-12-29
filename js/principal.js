/* ==========================================================================
   RGCET Document E-Request System - Principal Approval Module
   Level 2: Principal Approval for HOD-Verified Requests
   Defensive Null-Safe Implementation
   ========================================================================== */

let allPrincipalRequests = [];
let targetPrincipalReqId = null;

document.addEventListener('DOMContentLoaded', () => {
  const session = Auth.requireAuth('principal_admin');
  if (!session) return;

  loadPrincipalData();
  initPrincipalFilters();
});

function loadPrincipalData() {
  try {
    const allReqs = Storage.getRequests();

    // Filter requests that reached Level 2 (HOD verified or acted upon by Principal)
    allPrincipalRequests = allReqs.filter(r => {
      if (!r) return false;
      const status = r.currentStatus || '';
      const hodStat = r.hodStatus || r.officeStatus || '';

      return (
        hodStat === 'Verified & Forwarded' ||
        status === 'Forwarded to Principal' ||
        status === 'Approved' ||
        status === 'Document Ready' ||
        status === 'Rejected by Principal'
      );
    });

    const pending = allPrincipalRequests.filter(r => (r.currentStatus || '') === 'Forwarded to Principal').length;
    const approved = allPrincipalRequests.filter(r => {
      const s = r.currentStatus || '';
      return s === 'Approved' || s === 'Document Ready';
    }).length;
    const rejected = allPrincipalRequests.filter(r => (r.currentStatus || '') === 'Rejected by Principal').length;
    const totalProcessed = approved + rejected;

    const elPending = document.getElementById('principalStatPending');
    const elApproved = document.getElementById('principalStatApproved');
    const elRejected = document.getElementById('principalStatRejected');
    const elProcessed = document.getElementById('principalStatProcessed');

    if (elPending) elPending.textContent = pending;
    if (elApproved) elApproved.textContent = approved;
    if (elRejected) elRejected.textContent = rejected;
    if (elProcessed) elProcessed.textContent = totalProcessed;

    renderPrincipalTable(allPrincipalRequests);
  } catch (err) {
    console.error('Error loading Principal Dashboard data:', err);
    showToast('Error loading requests. Please refresh.', 'error');
  }
}

function initPrincipalFilters() {
  const searchInput = document.getElementById('principalSearchInput');
  const deptFilter = document.getElementById('principalDeptFilter');
  const docFilter = document.getElementById('principalDocFilter');
  const statusFilter = document.getElementById('principalStatusFilter');
  const dateFilter = document.getElementById('principalDateFilter');

  function applyFilters() {
    const searchVal = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const deptVal = deptFilter ? deptFilter.value : 'ALL';
    const docVal = docFilter ? docFilter.value : 'ALL';
    const statusVal = statusFilter ? statusFilter.value : 'ALL';
    const dateVal = dateFilter ? dateFilter.value : '';

    const filtered = allPrincipalRequests.filter(req => {
      if (!req) return false;
      const studentName = (req.studentName || '').toLowerCase();
      const regNo = (req.regNo || '').toLowerCase();
      const reqId = (req.id || '').toLowerCase();
      const dept = req.department || '';
      const docType = req.documentType || '';
      const status = req.currentStatus || '';
      const date = req.date || '';

      const matchSearch =
        studentName.includes(searchVal) ||
        regNo.includes(searchVal) ||
        reqId.includes(searchVal);

      const matchDept = (deptVal === 'ALL') || (dept === deptVal);
      const matchDoc = (docVal === 'ALL') || (docType === docVal);
      const matchStatus = (statusVal === 'ALL') || (status === statusVal);
      const matchDate = (!dateVal) || (date === dateVal);

      return matchSearch && matchDept && matchDoc && matchStatus && matchDate;
    });

    renderPrincipalTable(filtered);
  }

  if (searchInput) searchInput.addEventListener('input', applyFilters);
  if (deptFilter) deptFilter.addEventListener('change', applyFilters);
  if (docFilter) docFilter.addEventListener('change', applyFilters);
  if (statusFilter) statusFilter.addEventListener('change', applyFilters);
  if (dateFilter) dateFilter.addEventListener('change', applyFilters);
}

function renderPrincipalTable(requests) {
  const tbody = document.getElementById('principalRequestsTableBody');
  if (!tbody) return;

  if (!requests || requests.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
          No HOD-verified applications awaiting Principal action.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = requests.map(req => {
    const currentStatus = req.currentStatus || 'Pending';
    const statusLower = currentStatus.toLowerCase();

    let badgeClass = 'badge-pending';
    if (statusLower.includes('approve') || statusLower.includes('ready')) badgeClass = 'badge-approved';
    if (statusLower.includes('reject')) badgeClass = 'badge-rejected';

    const hodRemarksText = req.hodRemarks || req.officeRemarks || 'Verified by Department HOD';

    return `
      <tr>
        <td>
          <div style="font-weight: 700; color: var(--primary-dark);">${req.studentName || 'Student'}</div>
          <div style="font-size: 0.8rem; color: var(--text-muted);">${req.regNo || ''}</div>
        </td>
        <td><strong>${req.id || ''}</strong></td>
        <td>
          <div>${req.documentType || 'Document'}</div>
          <div style="font-size: 0.78rem; color: var(--text-muted);">${req.department || 'Engineering'}</div>
        </td>
        <td>
          <div style="font-size: 0.85rem; color: var(--text-muted); max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${hodRemarksText}">
            ${hodRemarksText}
          </div>
        </td>
        <td>
          <span class="badge ${badgeClass}">
            <span class="badge-dot"></span> ${currentStatus}
          </span>
        </td>
        <td>
          <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
            <button class="btn btn-secondary btn-sm" onclick="viewPrincipalRequestDetails('${req.id}')">Details</button>
            ${currentStatus === 'Forwarded to Principal' ? `
              <button class="btn btn-success btn-sm" onclick="openPrincipalApproveModal('${req.id}')">Approve</button>
              <button class="btn btn-danger btn-sm" onclick="openPrincipalRejectModal('${req.id}')">Reject</button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Approve Modal Handler
function openPrincipalApproveModal(reqId) {
  targetPrincipalReqId = reqId;
  const title = document.getElementById('principalApproveTitle');
  const remarksInput = document.getElementById('principalRemarksInput');

  if (title) title.textContent = `Approve Request (${reqId})`;
  if (remarksInput) remarksInput.value = 'Approved for official certificate issue and college seal.';

  openModal('principalApproveModal');
}

function confirmPrincipalApprove() {
  if (!targetPrincipalReqId) return;

  try {
    const remarksInput = document.getElementById('principalRemarksInput');
    const remarks = remarksInput ? remarksInput.value.trim() : '';
    Storage.principalApprove(targetPrincipalReqId, remarks);

    showToast(`Request ${targetPrincipalReqId} granted Principal Approval!`, 'success');
    closeModal('principalApproveModal');
    loadPrincipalData();
  } catch (err) {
    console.error('Error approving request:', err);
    showToast('Failed to approve request. Please try again.', 'error');
  }
}

// Reject Modal Handler
function openPrincipalRejectModal(reqId) {
  targetPrincipalReqId = reqId;
  const title = document.getElementById('principalRejectTitle');
  const reasonInput = document.getElementById('principalRejectionReason');
  const remarksInput = document.getElementById('principalRejectRemarks');

  if (title) title.textContent = `Reject Request (${reqId})`;
  if (reasonInput) reasonInput.value = '';
  if (remarksInput) remarksInput.value = '';

  openModal('principalRejectModal');
}

function confirmPrincipalReject() {
  if (!targetPrincipalReqId) return;

  try {
    const reasonInput = document.getElementById('principalRejectionReason');
    const remarksInput = document.getElementById('principalRejectRemarks');
    const reason = reasonInput ? reasonInput.value.trim() : '';
    const remarks = remarksInput ? remarksInput.value.trim() : '';

    if (!reason) {
      showToast('Mandatory Rejection Reason is required.', 'error');
      return;
    }

    Storage.principalReject(targetPrincipalReqId, reason, remarks);
    showToast(`Request ${targetPrincipalReqId} rejected by Principal.`, 'warning');
    closeModal('principalRejectModal');
    loadPrincipalData();
  } catch (err) {
    console.error('Error rejecting request:', err);
    showToast('Failed to reject request. Please try again.', 'error');
  }
}

// Details Modal (Full Defensive Null-Safety)
function viewPrincipalRequestDetails(reqId) {
  try {
    const req = Storage.getRequestById(reqId);
    if (!req) {
      showToast('Request details not found.', 'error');
      return;
    }

    const body = document.getElementById('principalDetailBody');
    if (!body) return;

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

    body.innerHTML = `
      ${statusNotice}
      <div style="font-size: 0.92rem; display: grid; gap: 0.75rem;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span><strong>Request ID:</strong> ${req.id || ''}</span>
          <span class="badge badge-${statusLower.includes('reject') ? 'rejected' : statusLower.includes('approve') || statusLower.includes('ready') ? 'approved' : 'pending'}">${currentStatus}</span>
        </div>
        <div><strong>Student Name:</strong> ${req.studentName || 'Student'} (${req.regNo || ''})</div>
        <div><strong>Department & Batch:</strong> ${req.department || 'Engineering'} (${req.batch || '2020-2024'})</div>
        <div><strong>Document Requested:</strong> ${req.documentType || 'Document'} (${req.copies || 1} Copy/Copies)</div>
        <div><strong>Reason for Request:</strong> ${req.reason || 'N/A'}</div>
        <div><strong>Delivery Method:</strong> ${req.deliveryMethod || 'Collect in College'} ${req.postalAddress ? `<br><small>Address: ${req.postalAddress}</small>` : ''}</div>
        
        <div style="background: var(--primary-light); padding: 0.85rem; border-radius: var(--radius-md); border: 1px solid rgba(30,64,175,0.15);">
          <strong>Department HOD Verification Remarks:</strong><br>
          ${req.hodRemarks || req.officeRemarks || 'Verified by Department HOD.'}
        </div>

        ${req.rejectedBy ? `
          <div style="background: var(--rejected-bg); border: 1px solid var(--rejected-border); padding: 0.85rem; border-radius: var(--radius-md); color: var(--rejected-color);">
            <strong>Rejected By:</strong> ${req.rejectedBy}<br>
            <strong>Rejection Reason:</strong> ${req.rejectionReason}
          </div>
        ` : ''}

        ${req.principalRemarks ? `<div><strong>Principal Remarks:</strong> ${req.principalRemarks}</div>` : ''}

        <hr style="border-top: 1px solid var(--border-color); margin: 0.75rem 0;">

        <h4 style="color: var(--primary-dark); font-size: 1rem;">Complete Application Log & Timeline</h4>
        <div class="timeline-container">
          ${timelineHtml}
        </div>
      </div>
    `;

    openModal('principalDetailModal');
  } catch (err) {
    console.error('Error opening Principal Detail modal:', err);
    showToast('Could not load request details.', 'error');
  }
}
