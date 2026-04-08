/**
 * ============================================================================
 * PRO WEB CASTER ARCHITECTURE - FRONTEND
 * FILE: /public/src/api/client.js
 * ROLE: HTTP Client for Google Apps Script Backend
 * ============================================================================
 */

const ApiClient = {
    // ⚠️ SINGLE SOURCE OF TRUTH FOR API URL ⚠️
    // Replace this with your exact Google Apps Script Web App URL ending in /exec
    BASE_URL: 'https://script.google.com/macros/s/AKfycbzvAYjJ_vra1AfHGVGc-e3tUHsKNx6YQcv4e4QVCvryS7OEH1jvDgn8D43avPWjAOLO/exec',

    /**
     * Fetches the mapping of Schools and their respective Students.
     * @returns {Promise<Object>} Example: { "SMK A": ["Ali", "Abu"], "SMK B": ["Ahmad"] }
     */
    fetchSchoolData: async function() {
        try {
            // Append ?action=getData to trigger the specific doGet block in api.gs
            const response = await fetch(`${this.BASE_URL}?action=getData`, {
                method: 'GET',
                // redirect: 'follow' is crucial for GAS which redirects to a temporary URL to serve content
                redirect: 'follow'
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();

            if (result.status === 'success') {
                return result.data;
            } else {
                throw new Error(result.message || 'Ralat yang tidak diketahui dari pelayan.');
            }

        } catch (error) {
            console.error('Error fetching school data:', error);
            throw new Error('Gagal menghubungi pangkalan data. Sila semak sambungan internet anda.');
        }
    },

    /**
     * Submits the form payload (text + base64 file) to the backend.
     * @param {Object} payload - { sekolah, namaPeserta, taskName, fileName, fileBase64 }
     * @returns {Promise<Object>} The success response from GAS
     */
    submitTaskData: async function(payload) {
        try {
             const response = await fetch(this.BASE_URL, {
                method: 'POST',
                // Text/Plain is often safer for GAS CORS bypassing than application/json
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8', 
                },
                body: JSON.stringify(payload),
                redirect: 'follow'
            });

            if (!response.ok) {
                 throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();

            if (result.status === 'success') {
                return result;
            } else {
                throw new Error(result.message || 'Pelayan gagal memproses muat naik.');
            }

        } catch (error) {
             console.error('Error submitting data:', error);
             throw new Error('Gagal menghantar tugasan. Sila pastikan fail tidak terlalu besar dan cuba lagi.');
        }
    }
};