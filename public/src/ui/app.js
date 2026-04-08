/**
 * ============================================================================
 * PRO WEB CASTER ARCHITECTURE - FRONTEND
 * FILE: /public/src/ui/app.js
 * ROLE: User Interface Controller & DOM Manipulation
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // --- DOM Elements ---
    const form = document.getElementById('submissionForm');
    const sekolahSelect = document.getElementById('sekolah');
    const pesertaSelect = document.getElementById('namaPeserta');
    const fileInput = document.getElementById('fileHex');
    const fileNameDisplay = document.getElementById('fileNameDisplay');
    const submitBtn = document.getElementById('submitBtn');
    const submitText = document.getElementById('submitText');
    const submitSpinner = document.getElementById('submitSpinner');
    const statusContainer = document.getElementById('statusContainer');
    const statusMessage = document.getElementById('statusMessage');

    // --- State Management ---
    let schoolDataStore = {}; // Stores the mapping of { "SchoolName": ["StudentA", "StudentB"] }
    let selectedFileBase64 = null;

    // --- Initialization ---
    init();

    async function init() {
        try {
            // Fetch mapping data from GAS API
            schoolDataStore = await ApiClient.fetchSchoolData();
            populateSchoolDropdown();
        } catch (error) {
            showStatus(error.message, 'error');
            sekolahSelect.innerHTML = '<option value="" disabled selected>Gagal memuatkan data</option>';
        }
    }

    // --- UI Updaters ---
    
    function populateSchoolDropdown() {
        // Clear existing options
        sekolahSelect.innerHTML = '<option value="" disabled selected>Sila pilih sekolah</option>';
        
        const schools = Object.keys(schoolDataStore);
        
        if (schools.length === 0) {
            sekolahSelect.innerHTML = '<option value="" disabled selected>Tiada data sekolah ditemui</option>';
            return;
        }

        schools.forEach(school => {
            const option = document.createElement('option');
            option.value = school;
            option.textContent = school;
            sekolahSelect.appendChild(option);
        });

        // Enable school selection
        sekolahSelect.disabled = false;
    }

    function populateStudentDropdown(schoolName) {
        // Clear existing options
        pesertaSelect.innerHTML = '<option value="" disabled selected>Sila pilih nama peserta</option>';
        
        const students = schoolDataStore[schoolName] || [];
        
        students.forEach(student => {
            const option = document.createElement('option');
            option.value = student;
            option.textContent = student;
            pesertaSelect.appendChild(option);
        });

        // Enable student selection
        pesertaSelect.disabled = false;
    }

    function showStatus(message, type) {
        statusContainer.classList.remove('hidden', 'bg-red-50', 'text-red-700', 'bg-green-50', 'text-green-700');
        statusMessage.textContent = message;

        if (type === 'error') {
            statusContainer.classList.add('bg-red-50', 'text-red-700');
        } else if (type === 'success') {
            statusContainer.classList.add('bg-green-50', 'text-green-700');
        }
    }

    function toggleLoadingState(isLoading) {
        const inputs = form.querySelectorAll('input, select, button');
        inputs.forEach(el => el.disabled = isLoading);
        
        if (isLoading) {
            submitText.textContent = 'Sedang Menghantar...';
            submitSpinner.classList.remove('hidden');
        } else {
            submitText.textContent = 'Hantar Tugasan';
            submitSpinner.classList.add('hidden');
            // Re-enable validation driven logic
            validateForm(); 
        }
    }

    // --- Event Listeners ---

    // 1. Cascading Dropdown Logic
    sekolahSelect.addEventListener('change', (e) => {
        const selectedSchool = e.target.value;
        populateStudentDropdown(selectedSchool);
        validateForm();
    });

    // 2. File Selection & Validation
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) {
            fileNameDisplay.textContent = 'Hanya fail berekstensi .hex dibenarkan';
            fileNameDisplay.classList.remove('text-blue-600', 'text-red-600');
            selectedFileBase64 = null;
            validateForm();
            return;
        }

        // Validate extension
        if (!file.name.toLowerCase().endsWith('.hex')) {
            fileNameDisplay.textContent = 'Ralat: Fail MESTI berformat .hex!';
            fileNameDisplay.classList.add('text-red-600');
            fileNameDisplay.classList.remove('text-blue-600', 'text-gray-500');
            fileInput.value = ''; // Reset input
            selectedFileBase64 = null;
            validateForm();
            return;
        }

        // Display filename and read as Base64
        fileNameDisplay.textContent = `Fail dipilih: ${file.name}`;
        fileNameDisplay.classList.add('text-blue-600');
        fileNameDisplay.classList.remove('text-red-600', 'text-gray-500');

        const reader = new FileReader();
        reader.onload = (event) => {
            selectedFileBase64 = event.target.result;
            validateForm();
        };
        reader.readAsDataURL(file);
    });

    // 3. Form Validation Enforcer
    form.addEventListener('change', validateForm);

    function validateForm() {
        const schoolChecked = sekolahSelect.value !== "";
        const studentChecked = pesertaSelect.value !== "";
        const taskChecked = document.querySelector('input[name="taskName"]:checked') !== null;
        const fileChecked = selectedFileBase64 !== null;

        submitBtn.disabled = !(schoolChecked && studentChecked && taskChecked && fileChecked);
    }

    // 4. Form Submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Safety check
        if (!selectedFileBase64) return;

        toggleLoadingState(true);
        statusContainer.classList.add('hidden');

        const payload = {
            sekolah: sekolahSelect.value,
            namaPeserta: pesertaSelect.value,
            taskName: document.querySelector('input[name="taskName"]:checked').value,
            fileName: fileInput.files[0].name,
            fileBase64: selectedFileBase64
        };

        try {
            const response = await ApiClient.submitTaskData(payload);
            showStatus('Tugasan berjaya dihantar dan direkod!', 'success');
            
            // Reset Form UX smoothly
            form.reset();
            pesertaSelect.innerHTML = '<option value="" disabled selected>Sila pilih sekolah terlebih dahulu</option>';
            pesertaSelect.disabled = true;
            fileNameDisplay.textContent = 'Hanya fail berekstensi .hex dibenarkan';
            fileNameDisplay.classList.remove('text-blue-600', 'text-red-600');
            fileNameDisplay.classList.add('text-gray-500');
            selectedFileBase64 = null;

        } catch (error) {
            showStatus(error.message, 'error');
        } finally {
            toggleLoadingState(false);
        }
    });

});