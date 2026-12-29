/* ==========================================================================
   RGCET Document E-Request System - Request Document Form Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const session = Auth.requireAuth('student');
  if (!session) return;

  prefillStudentDetails(session.user);
  initDeliveryMethodToggle();
  initRequestForm(session.user);
});

function prefillStudentDetails(user) {
  const nameInput = document.getElementById('studentName');
  const regNoInput = document.getElementById('registerNo');
  const deptInput = document.getElementById('department');
  const batchInput = document.getElementById('batch');

  if (nameInput) nameInput.value = user.fullName;
  if (regNoInput) regNoInput.value = user.registerNo;
  if (deptInput) deptInput.value = user.department || 'Computer Science & Engineering';
  if (batchInput) batchInput.value = user.batch || '2020-2024';
}

function initDeliveryMethodToggle() {
  const deliverySelect = document.getElementById('deliveryMethod');
  const postalGroup = document.getElementById('postalAddressGroup');

  if (deliverySelect && postalGroup) {
    deliverySelect.addEventListener('change', () => {
      if (deliverySelect.value === 'Postal Service') {
        postalGroup.style.display = 'block';
      } else {
        postalGroup.style.display = 'none';
      }
    });
  }
}

function initRequestForm(user) {
  const form = document.getElementById('documentRequestForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const yearOfPassing = document.getElementById('yearOfPassing').value.trim();
    const documentType = document.getElementById('documentType').value;
    const copies = parseInt(document.getElementById('copies').value, 10) || 1;
    const reason = document.getElementById('reason').value.trim();
    const deliveryMethod = document.getElementById('deliveryMethod').value;
    const postalAddress = document.getElementById('postalAddress') ? document.getElementById('postalAddress').value.trim() : '';

    // Validation
    if (!yearOfPassing || !documentType || !reason || !deliveryMethod) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    if (deliveryMethod === 'Postal Service' && !postalAddress) {
      showToast('Please provide your complete postal address.', 'error');
      return;
    }

    const requestPayload = {
      regNo: user.registerNo,
      studentName: user.fullName,
      department: user.department || 'Engineering',
      batch: user.batch || '2020-2024',
      yearOfPassing: yearOfPassing,
      documentType: documentType,
      copies: copies,
      reason: reason,
      deliveryMethod: deliveryMethod,
      postalAddress: postalAddress
    };

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner"></span> Submitting Request...`;
    }

    setTimeout(() => {
      try {
        const createdRequest = Storage.createRequest(requestPayload);
        
        // Trigger Success Animation Modal
        showSuccessModal(createdRequest.id);
      } catch (err) {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Submit Request';
        }
        showToast(err.message || 'Failed to submit request.', 'error');
      }
    }, 600);
  });
}

function showSuccessModal(requestId) {
  const modalContainer = document.getElementById('successModal');
  const reqIdSpan = document.getElementById('createdReqId');
  if (reqIdSpan) reqIdSpan.textContent = requestId;

  if (modalContainer) {
    openModal('successModal');
  } else {
    showToast(`Request Submitted Successfully! Request ID: ${requestId}`, 'success');
    setTimeout(() => {
      window.location.href = 'requests.html';
    }, 1500);
  }
}
