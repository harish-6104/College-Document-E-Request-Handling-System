/* ==========================================================================
   RGCET Document E-Request System - Department HOD Module
   Defensive Null-Safe Implementation
   ========================================================================== */

let allHODRequests = [];
let targetHODReqId = null;

document.addEventListener('DOMContentLoaded', () => {
  const session = Auth.requireAuth('hod_admin');
  if (!session) return;

  loadHODData();
  initHODFilters();
});

function loadHODData() {
  try {
    allHODRequests = Storage.getRequests();

    const total = allHODRequests.length;
    const pending = allHODRequests.filter(r => {
      if (!r) return false;
      const s = r.currentStatus || '';
      return s === 'Pending HOD Verification' || s === 'Pending Verification' || (r.hodStatus || '') === 'Pending';
    }).length;

    const forwarded = allHODRequests.filter(r => {
      if (!r) return false;
      const s = r.currentStatus || '';
      const h = r.hodStatus || '';
      return h === 'Verified & Forwarded' || s === 'Forwarded to Principal' || s === 'Approved' || s === 'Document Ready';
    }).length;

    const rejected = allHODRequests.filter(r => {
      if (!r) return false;
      const s = r.currentStatus || '';
      const h = r.hodStatus || '';
      return h === 'Rejected' || s === 'Rejected by HOD' || s === 'Rejected by Office';
    }).length;

    const elTotal = document.getElementById('hodStatTotal');
    const elPending = document.getElementById('hodStatPending');
    const elForwarded = document.getElementById('hodStatForwarded');
    const elRejected = document.getElementById('hodStatRejected');

    if (elTotal) elTotal.textContent = total;
    if (elPending) elPending.textContent = pending;
    if (elForwarded) elForwarded.textContent = forwarded;
    if (elRejected) elRejected.textContent = rejected;

    renderHODTable(allHODRequests);
  } catch (err) {
    console.error('Error loading HOD Data:', err);
    showToast('Error loading HOD Dashboard data.', 'error');
  }
}

function initHODFilters() {
  const searchInput = document.getElementById('adminSearchInput');
  const deptFilter = document.getElementById('adminDeptFilter');
  const docFilter = document.getElementById('adminDocFilter');
  const statusFilter = document.getElementById('adminStatusFilter');
  const dateFilter = document.getElementById('adminDateFilter');

  function applyFilters() {
    const searchVal = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const deptVal = deptFilter ? deptFilter.value : 'ALL';
    const docVal = docFilter ? docFilter.value : 'ALL';
    const statusVal = statusFilter ? statusFilter.value : 'ALL';
    const dateVal = dateFilter ? dateFilter.value : '';

    const filtered = allHODRequests.filter(req => {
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

    renderHODTable(filtered);
  }

  if (searchInput) searchInput.addEventListener('input', applyFilters);
  if (deptFilter) deptFilter.addEventListener('change', applyFilters);
  if (docFilter) docFilter.addEventListener('change', applyFilters);
  if (statusFilter) statusFilter.addEventListener('change', applyFilters);
  if (dateFilter) dateFilter.addEventListener('change', applyFilters);
}

function renderHODTable(requests) {
  const tbody = document.getElementById('hodRequestsTableBody');
  if (!tbody) return;

  if (!requests || requests.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
          No applications match your filter criteria.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = requests.map(req => {
    const currentStatus = req.currentStatus || 'Pending HOD Verification';
    const statusLower = currentStatus.toLowerCase();

    let badgeClass = 'badge-pending';
    if (statusLower.includes('approve') || statusLower.includes('ready')) badgeClass = 'badge-approved';
    if (statusLower.includes('reject')) badgeClass = 'badge-rejected';

    const isPending =
      currentStatus === 'Pending HOD Verification' ||
      currentStatus === 'Pending Verification' ||
      (req.hodStatus || '') === 'Pending';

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
        <td>${req.date || ''}</td>
        <td>
          <span class="badge ${badgeClass}">
            <span class="badge-dot"></span> ${currentStatus}
          </span>
        </td>
        <td>
          <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
            <button class="btn btn-secondary btn-sm" onclick="viewHODRequestDetails('${req.id}')">Details</button>
            ${isPending ? `
              <button class="btn btn-primary btn-sm" onclick="openHODForwardModal('${req.id}')">Verify & Forward</button>
              <button class="btn btn-danger btn-sm" onclick="openHODRejectModal('${req.id}')">Reject</button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Forward Modal Logic
function openHODForwardModal(reqId) {
  targetHODReqId = reqId;
  const title = document.getElementById('hodForwardModalTitle');
  const remarksInput = document.getElementById('hodForwardRemarksInput');

  if (title) title.textContent = `Verify & Forward Request (${reqId})`;
  if (remarksInput) remarksInput.value = 'Academic records verified by Department HOD. Clearance confirmed.';

  openModal('hodForwardModal');
}

function confirmHODForward() {
  if (!targetHODReqId) return;

  try {
    const remarksInput = document.getElementById('hodForwardRemarksInput');
    const remarks = remarksInput ? remarksInput.value.trim() : '';
    Storage.hodVerifyAndForward(targetHODReqId, remarks);

    showToast(`Request ${targetHODReqId} verified and forwarded to Principal!`, 'success');
    closeModal('hodForwardModal');
    loadHODData();
  } catch (err) {
    console.error('Error forwarding request:', err);
    showToast('Failed to forward request. Please try again.', 'error');
  }
}

// Reject Modal Logic
function openHODRejectModal(reqId) {
  targetHODReqId = reqId;
  const title = document.getElementById('hodRejectModalTitle');
  const reasonInput = document.getElementById('hodRejectionReason');
  const remarksInput = document.getElementById('hodRejectRemarks');

  if (title) title.textContent = `Reject Application (${reqId})`;
  if (reasonInput) reasonInput.value = '';
  if (remarksInput) remarksInput.value = '';

  openModal('hodRejectModal');
}

function confirmHODReject() {
  if (!targetHODReqId) return;

  try {
    const reasonInput = document.getElementById('hodRejectionReason');
    const remarksInput = document.getElementById('hodRejectRemarks');
    const reason = reasonInput ? reasonInput.value.trim() : '';
    const remarks = remarksInput ? remarksInput.value.trim() : '';

    if (!reason) {
      showToast('Mandatory Rejection Reason is required.', 'error');
      return;
    }

    Storage.hodReject(targetHODReqId, reason, remarks);
    showToast(`Request ${targetHODReqId} rejected by Department HOD.`, 'warning');
    closeModal('hodRejectModal');
    loadHODData();
  } catch (err) {
    console.error('Error rejecting request:', err);
    showToast('Failed to reject request. Please try again.', 'error');
  }
}

// Detail View Modal with Step Timeline (Full Defensive Null-Safety)
function viewHODRequestDetails(reqId) {
  try {
    const req = Storage.getRequestById(reqId);
    if (!req) {
      showToast('Request details not found.', 'error');
      return;
    }

    const body = document.getElementById('hodDetailBody');
    if (!body) return;

    const currentStatus = req.currentStatus || 'Pending HOD Verification';
    const statusLower = currentStatus.toLowerCase();

    const timelineHtml = (req.timeline || []).map(t => `
      <div class="timeline-step ${t.status || ''}">
        <div class="timeline-title">${t.title || 'Step'}</div>
        <div class="timeline-date">${t.date || ''}</div>
        ${t.remarks ? `<div class="timeline-remarks">${t.remarks}</div>` : ''}
      </div>
    `).join('');

    body.innerHTML = `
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
        
        ${req.rejectedBy ? `
          <div style="background: var(--rejected-bg); border: 1px solid var(--rejected-border); padding: 0.85rem; border-radius: var(--radius-md); color: var(--rejected-color);">
            <strong>Rejected By:</strong> ${req.rejectedBy}<br>
            <strong>Rejection Reason:</strong> ${req.rejectionReason}
          </div>
        ` : ''}

        ${(req.hodRemarks || req.officeRemarks) ? `<div><strong>HOD Remarks:</strong> ${req.hodRemarks || req.officeRemarks}</div>` : ''}
        ${req.principalRemarks ? `<div><strong>Principal Remarks:</strong> ${req.principalRemarks}</div>` : ''}

        <hr style="border-top: 1px solid var(--border-color); margin: 0.75rem 0;">

        <h4 style="color: var(--primary-dark); font-size: 1rem;">Application Step Timeline</h4>
        <div class="timeline-container">
          ${timelineHtml}
        </div>
      </div>
    `;

    openModal('hodDetailModal');
  } catch (err) {
    console.error('Error opening HOD Detail modal:', err);
    showToast('Could not load request details.', 'error');
  }
}
