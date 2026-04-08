/**
 * ============================================================================
 * PRO WEB CASTER ARCHITECTURE - FRONTEND
 * FILE: /public/src/ui/app.js
 * ROLE: User Interface Controller & DOM Manipulation (V2)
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

    // Status Panel Elements (V2)
    const statusPanel = document.getElementById('statusPanel');
    const statusSpinner = document.getElementById('statusSpinner');
    const statusTask1 = document.getElementById('statusTask1');
    const statusTask2 = document.getElementById('statusTask2');
    const statusTask3 = document.getElementById('statusTask3');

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

        sekolahSelect.disabled = false;
    }

    function populateStudentDropdown(schoolName) {
        pesertaSelect.innerHTML = '<option value="" disabled selected>Sila pilih nama peserta</option>';
        
        const students = schoolDataStore[schoolName] || [];
        students.forEach(student => {
            const option = document.createElement('option');
            option.value = student;
            option.textContent = student;
            pesertaSelect.appendChild(option);
        });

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
            validateForm(); 
        }
    }

    // --- Status Panel Logic (V2) ---
    async function fetchAndRenderStudentStatus(sekolah, namaPeserta) {
        statusPanel.classList.remove('hidden');
        statusSpinner.classList.remove('hidden');
        
        // Show loading state in task slots
        const loadingHtml = '<span class="text-gray-400 italic text-xs">Menyemak...</span>';
        statusTask1.innerHTML = loadingHtml;
        statusTask2.innerHTML = loadingHtml;
        statusTask3.innerHTML = loadingHtml;

        try {
            const statusData = await ApiClient.fetchStudentStatus(sekolah, namaPeserta);
            renderStatusPanel(statusData);
        } catch (error) {
            const errorHtml = '<span class="text-red-500 italic text-xs">Gagal menyemak</span>';
            statusTask1.innerHTML = errorHtml;
            statusTask2.innerHTML = errorHtml;
            statusTask3.innerHTML = errorHtml;
        } finally {
            statusSpinner.classList.add('hidden');
        }
    }

    function renderStatusPanel(statusData) {
        const tasks = [
            { id: 'Tugasan 1', element: statusTask1 },
            { id: 'Tugasan 2', element: statusTask2 },
            { id: 'Tugasan 3', element: statusTask3 }
        ];

        tasks.forEach(task => {
            const fileUrl = statusData[task.id];
            
            if (fileUrl) {
                // Render green badge and download button
                task.element.innerHTML = `
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                        Telah Dihantar
                    </span>
                    <a href="${fileUrl}" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-800 flex items-center bg-blue-50 px-2 py-1 rounded text-xs transition-colors border border-blue-200">
                        <svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                        Download
                    </a>
                `;
            } else {
                // Render gray badge
                task.element.innerHTML = `
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600">
                        Belum Dihantar
                    </span>
                `;
            }
        });
    }

    // --- Event Listeners ---

    // 1. Cascading Dropdown Logic
    sekolahSelect.addEventListener('change', (e) => {
        const selectedSchool = e.target.value;
        populateStudentDropdown(selectedSchool);
        statusPanel.classList.add('hidden'); // Hide status panel when school changes
        validateForm();
    });

    // 2. Student Selection Logic (V2 - Triggers Status Fetch)
    pesertaSelect.addEventListener('change', (e) => {
        const selectedSchool = sekolahSelect.value;
        const selectedStudent = e.target.value;
        if (selectedSchool && selectedStudent) {
            fetchAndRenderStudentStatus(selectedSchool, selectedStudent);
        }
        validateForm();
    });

    // 3. File Selection & Validation
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) {
            fileNameDisplay.textContent = 'Hanya fail berekstensi .hex dibenarkan';
            fileNameDisplay.classList.remove('text-blue-600', 'text-red-600');
            selectedFileBase64 = null;
            validateForm();
            return;
        }

        if (!file.name.toLowerCase().endsWith('.hex')) {
            fileNameDisplay.textContent = 'Ralat: Fail MESTI berformat .hex!';
            fileNameDisplay.classList.add('text-red-600');
            fileNameDisplay.classList.remove('text-blue-600', 'text-gray-500');
            fileInput.value = ''; 
            selectedFileBase64 = null;
            validateForm();
            return;
        }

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

    // 4. Form Validation Enforcer
    form.addEventListener('change', validateForm);

    function validateForm() {
        const schoolChecked = sekolahSelect.value !== "";
        const studentChecked = pesertaSelect.value !== "";
        const taskChecked = document.querySelector('input[name="taskName"]:checked') !== null;
        const fileChecked = selectedFileBase64 !== null;

        submitBtn.disabled = !(schoolChecked && studentChecked && taskChecked && fileChecked);
    }

    // 5. Form Submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!selectedFileBase64) return;

        toggleLoadingState(true);
        statusContainer.classList.add('hidden');

        const selectedSchool = sekolahSelect.value;
        const selectedStudent = pesertaSelect.value;

        const payload = {
            sekolah: selectedSchool,
            namaPeserta: selectedStudent,
            taskName: document.querySelector('input[name="taskName"]:checked').value,
            fileName: fileInput.files[0].name,
            fileBase64: selectedFileBase64
        };

        try {
            await ApiClient.submitTaskData(payload);
            showStatus('Tugasan berjaya dihantar dan direkod!', 'success');
            
            // UX Improvement: Keep the student/school selected. Only clear the task & file.
            const radios = document.querySelectorAll('input[name="taskName"]');
            radios.forEach(radio => radio.checked = false);
            
            fileInput.value = '';
            fileNameDisplay.textContent = 'Hanya fail berekstensi .hex dibenarkan';
            fileNameDisplay.classList.remove('text-blue-600', 'text-red-600');
            fileNameDisplay.classList.add('text-gray-500');
            selectedFileBase64 = null;
            validateForm(); 

            // Auto-refresh the status panel so the user sees the download link immediately
            fetchAndRenderStudentStatus(selectedSchool, selectedStudent);

        } catch (error) {
            showStatus(error.message, 'error');
        } finally {
            toggleLoadingState(false);
        }
    });

});