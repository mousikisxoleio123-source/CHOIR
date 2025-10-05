document.addEventListener('DOMContentLoaded', () => {
    // Κουμπιά εναλλαγής φάσεων
    const phase1Section = document.getElementById('phase-1');
    const phase2Section = document.getElementById('phase-2');

    const goToFormBtn = document.getElementById('go-to-form-btn');
    const goToListBtn = document.getElementById('go-to-list-btn');

    // Φόρμα και στοιχεία της
    const choristForm = document.getElementById('chorist-form');
    const fullNameInput = document.getElementById('full-name');
    const gradeInput = document.getElementById('grade');
    const sectionInput = document.getElementById('section');
    const sopranoCheckbox = document.getElementById('soprano');
    const altoCheckbox = document.getElementById('alto');
    const ratingInput = document.getElementById('rating');
    const soloCheckbox = document.getElementById('solo');
    const notesTextarea = document.getElementById('notes');
    const schoolYearSelect = document.getElementById('school-year');

    // Πίνακας
    const tableBody = document.getElementById('table-body');

    // Κουμπιά Εξαγωγής/Εισαγωγής
    const exportBtn = document.getElementById('export-btn');
    const importInput = document.getElementById('import-csv');
    // Νέο κουμπί στην Phase 2 για άμεση εξαγωγή Excel
    const exportExcelBtnDirect = document.getElementById('export-excel-btn-direct'); 

    // Αναζήτηση
    const searchNameInput = document.getElementById('search-name-input');
    const searchGradeInput = document.getElementById('search-grade-input');
    const searchSectionInput = document.getElementById('search-section-input');
    const searchVoiceType = document.getElementById('search-voice-type');
    const searchRatingInput = document.getElementById('search-rating-input');
    const searchBtn = document.getElementById('search-btn');

    // Δεδομένα
    let choristData = JSON.parse(localStorage.getItem('choristData')) || [];
    let deletedChorists = JSON.parse(localStorage.getItem('deletedChorists')) || [];
    let editingIndex = -1;

    // Λειτουργία για τη δημιουργία των σχολικών ετών
    function populateSchoolYears() {
        const currentYear = new Date().getFullYear();
        const startYear = currentYear;
        const endYear = currentYear + 20;

        for (let year = startYear; year <= endYear; year++) {
            const nextYear = year + 1;
            const schoolYear = `${year}-${nextYear}`;
            const option = document.createElement('option');
            option.value = schoolYear;
            option.textContent = schoolYear;
            schoolYearSelect.appendChild(option);
        }
    }

    // Εναλλαγή μεταξύ φάσεων
    if (goToListBtn) {
        goToListBtn.addEventListener('click', () => {
            phase1Section.classList.add('hidden');
            phase2Section.classList.remove('hidden');
            renderTable();
        });
    }

    if (goToFormBtn) {
        goToFormBtn.addEventListener('click', () => {
            phase2Section.classList.add('hidden');
            phase1Section.classList.remove('hidden');
            editingIndex = -1;
            choristForm.reset();
            document.getElementById('save-btn').textContent = 'Αποθήκευση';
        });
    }

    // Φάση 1: Αποθήκευση Δεδομένων
    if (choristForm) {
        choristForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const newChorist = {
                fullName: fullNameInput.value,
                grade: gradeInput.value,
                section: sectionInput.value,
                soprano: sopranoCheckbox.checked,
                alto: altoCheckbox.checked,
                rating: parseInt(ratingInput.value),
                solo: soloCheckbox.checked,
                notes: notesTextarea.value
            };

            if (editingIndex > -1) {
                choristData[editingIndex] = newChorist;
                editingIndex = -1;
                document.getElementById('save-btn').textContent = 'Αποθήκευση';
            } else {
                choristData.push(newChorist);
            }

            saveData();
            choristForm.reset();
            alert('Τα δεδομένα αποθηκεύτηκαν επιτυχώς!');
        });

        // Φάση 1: Καθαρισμός φόρμας
        document.getElementById('clear-form-btn').addEventListener('click', () => {
            choristForm.reset();
            editingIndex = -1;
            document.getElementById('save-btn').textContent = 'Αποθήκευση';
        });

        // Φάση 1 & 2: Εξαγωγή σε CSV
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                const allChorists = [...choristData, ...deletedChorists];
                const headers = ['Ονοματεπώνυμο', 'Τάξη', 'Τμήμα', 'Κατηγορία Φωνής', 'Βαθμολογία', 'Σόλο', 'Παρατηρήσεις'];
                const csvRows = [
                    headers.join(','),
                    ...allChorists.map(c => {
                        let voiceCategory = '';
                        if (c.soprano && c.alto) {
                            voiceCategory = 'Σοπράνο, Άλτο';
                        } else if (c.soprano) {
                            voiceCategory = 'Σοπράνο';
                        } else if (c.alto) {
                            voiceCategory = 'Άλτο';
                        }
                        const soloText = c.solo ? 'Σόλο' : '';
                        // Το πεδίο notes τυλίγεται σε εισαγωγικά για να διατηρήσει τα κόμματα
                        const notes = `"${c.notes.replace(/"/g, '""')}"`; // Escape double quotes
                        return `${c.fullName},${c.grade},${c.section},"${voiceCategory}",${c.rating},${soloText},${notes}`;
                    })
                ];
                const csvString = csvRows.join('\n');
                const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
                const blob = new Blob([bom, csvString], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = 'chorist_data_ALL.csv';
                link.click();
            });
        }

        // Φάση 1 & 2: Εισαγωγή από CSV
        if (importInput) {
            importInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = function(event) {
                    const text = event.target.result;
                    
                    // *** ΔΙΟΡΘΩΣΗ: Αφαίρεση BOM και Ενοποίηση Line Endings ***
                    const cleanText = text.startsWith('\ufeff') ? text.substring(1) : text; 
                    const normalizedText = cleanText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
                    
                    const rows = normalizedText.split('\n').slice(1).filter(row => row.trim() !== '');

                    const importedData = rows.map(row => {
                        const finalColumns = [];
                        let inQuotes = false;
                        let currentField = '';
                        
                        const cleanRow = row.replace(/""/g, '__DOUBLE_QUOTE_ESCAPE__'); 

                        for (let i = 0; i < cleanRow.length; i++) {
                            const char = cleanRow[i];

                            if (char === '"') {
                                inQuotes = !inQuotes;
                            } else if (char === ',' && !inQuotes) {
                                finalColumns.push(currentField.trim().replace(/^"|"$/g, '').replace(/__DOUBLE_QUOTE_ESCAPE__/g, '"'));
                                currentField = '';
                            } else {
                                currentField += char;
                            }
                        }
                        finalColumns.push(currentField.trim().replace(/^"|"$/g, '').replace(/__DOUBLE_QUOTE_ESCAPE__/g, '"'));

                        if (finalColumns.length < 7 || finalColumns.every(col => col === '')) {
                            return null;
                        }

                        const fullName = finalColumns[0] || '';
                        const grade = finalColumns[1] || '';
                        const section = finalColumns[2] || '';
                        const voiceCategory = finalColumns[3] ? finalColumns[3].toLowerCase().trim() : '';
                        const rating = finalColumns[4] ? parseInt(finalColumns[4]) : null;
                        const soloText = finalColumns[5] ? finalColumns[5].toLowerCase().trim() : '';
                        const notes = finalColumns[6] ? finalColumns[6] : '';
                        
                        // Λογική αναγνώρισης 's' και 'a' - Ενημερώθηκε για διπλή κατηγορία φωνής
                        const soprano = voiceCategory.includes('σοπράνο') || voiceCategory.includes('soprano') || voiceCategory.includes('s');
                        const alto = voiceCategory.includes('άλτο') || voiceCategory.includes('alto') || voiceCategory.includes('a');
                        
                        const solo = soloText === 'ναι' || soloText === 'yes' || soloText === 'σόλο' || soloText === 'solo';
                        
                        return {
                            fullName: fullName,
                            grade: grade,
                            section: section,
                            soprano: soprano,
                            alto: alto,
                            rating: rating,
                            solo: solo,
                            notes: notes
                        };
                    }).filter(Boolean);
                    
                    if (importedData.length === 0 && normalizedText.split('\n').length > 1) {
                         alert('Προσοχή: Η εισαγωγή απέτυχε. Βεβαιωθείτε ότι το αρχείο CSV έχει 7 στήλες και τα δεδομένα είναι σωστά διαμορφωμένα.');
                         return;
                    }

                    choristData = importedData;
                    deletedChorists = [];
                    saveData();
                    alert(`Εισήχθησαν επιτυχώς ${importedData.length} εγγραφές!`);
                    renderTable();
                };
                reader.readAsText(file, 'UTF-8');
            });
        }
    }


    // Φάση 2: Προβολή πίνακα
    function renderTable(filteredData = choristData) {
        if (!tableBody) return;
        tableBody.innerHTML = '';
        filteredData.forEach((chorist, index) => {
            const row = tableBody.insertRow();
            if (chorist.alto) {
                row.classList.add('alto-row');
            }
            row.insertCell(0).textContent = index + 1;
            row.insertCell(1).textContent = chorist.fullName;
            row.insertCell(2).textContent = chorist.grade;
            row.insertCell(3).textContent = chorist.section;
            row.insertCell(4).textContent = chorist.soprano ? '✔' : '';
            row.insertCell(5).textContent = chorist.alto ? '✔' : '';
            row.insertCell(6).textContent = chorist.rating;
            row.insertCell(7).textContent = chorist.solo ? '✔' : '';
            row.insertCell(8).textContent = chorist.notes;

            const actionsCell = row.insertCell(9);
            const editButton = document.createElement('button');
            editButton.innerHTML = '&#x25CB;';
            editButton.classList.add('icon-btn', 'edit-btn');
            editButton.onclick = () => editChorist(chorist, index);
            actionsCell.appendChild(editButton);

            const deleteButton = document.createElement('button');
            deleteButton.innerHTML = '&#x2715;';
            deleteButton.classList.add('icon-btn', 'delete-btn');
            // Αυτό είναι το κουμπί ΠΡΟΣΩΡΙΝΗΣ Διαγραφής (μεταφορά στα deletedChorists)
            deleteButton.onclick = () => deleteChorist(chorist); // ΔΙΟΡΘΩΣΗ: Περνάμε το αντικείμενο, όχι τον δείκτη του φιλτραρισμένου πίνακα
            actionsCell.appendChild(deleteButton);

            // ΝΕΟ: Κουμπί ΟΡΙΣΤΙΚΗΣ Διαγραφής (κάδος)
            const permanentDeleteButton = document.createElement('button');
            permanentDeleteButton.innerHTML = '&#x1F5D1;'; // Σύμβολο κάδου
            permanentDeleteButton.classList.add('icon-btn', 'permanent-delete-btn');
            permanentDeleteButton.onclick = () => permanentlyDeleteChorist(chorist); // ΔΙΟΡΘΩΣΗ: Περνάμε το αντικείμενο, όχι τον δείκτη του φιλτραρισμένου πίνακα
            actionsCell.appendChild(permanentDeleteButton);
        });
    }

    // Φάση 2: Λογική Αναζήτησης 
    function filterTable() {
        const searchNameInput = document.getElementById('search-name-input');
        const searchGradeInput = document.getElementById('search-grade-input');
        const searchSectionInput = document.getElementById('search-section-input');
        const searchVoiceType = document.getElementById('search-voice-type');
        const searchRatingInput = document.getElementById('search-rating-input');

        if (!searchNameInput) return [];
        
        const nameQuery = searchNameInput.value.toLowerCase();
        
        const gradeQueries = searchGradeInput.value.toLowerCase().split(',').map(s => s.trim()).filter(s => s !== '');
        const sectionQueries = searchSectionInput.value.toLowerCase().split(',').map(s => s.trim()).filter(s => s !== '');
        
        const voiceTypeQuery = searchVoiceType.value.toLowerCase();
        const ratingQuery = searchRatingInput.value;
        const allChorists = [...choristData]; // Αναζήτηση ΜΟΝΟ στους ενεργούς

        const filtered = allChorists.filter(chorist => {
            const nameMatch = chorist.fullName.toLowerCase().includes(nameQuery);
            
            const gradeMatch = gradeQueries.length === 0 || gradeQueries.some(gq => chorist.grade.toLowerCase().includes(gq));
            
            const sectionMatch = sectionQueries.length === 0 || sectionQueries.some(sq => chorist.section.toLowerCase().includes(sq));
            
            const voiceMatch = voiceTypeQuery === '' ||
                               (voiceTypeQuery === 'soprano' && chorist.soprano) ||
                               (voiceTypeQuery === 'alto' && chorist.alto) ||
                               (voiceTypeQuery === 'solo' && chorist.solo);
            const ratingMatch = ratingQuery === '' || parseInt(chorist.rating) === parseInt(ratingQuery);
            
            return nameMatch && gradeMatch && sectionMatch && voiceMatch && ratingMatch;
        });
        return filtered;
    }

    // Φάση 2: Προσθήκη Event Listener στο κουμπί αναζήτησης
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            const filteredData = filterTable();
            renderTable(filteredData);
        });
    }

    // Φάση 2: Λειτουργία Προσωρινής Διαγραφής (μεταφορά στο deletedChorists)
    function deleteChorist(choristToDelete) {
        if (confirm(`Είστε σίγουροι ότι θέλετε να διαγράψετε προσωρινά τον/την ${choristToDelete.fullName};`)) {
            // Βρίσκουμε τον πραγματικό δείκτη
            const indexInMainArray = choristData.findIndex(c => c === choristToDelete);
        
            if (indexInMainArray > -1) {
                 const deleted = choristData.splice(indexInMainArray, 1)[0];
                 deletedChorists.push(deleted);
                 saveData();
                 
                 // Επαναδημιουργία του πίνακα διατηρώντας το τρέχον φίλτρο
                 const filteredData = filterTable(); 
                 renderTable(filteredData);
            }
        }
    }
    
    // Φάση 2: Λειτουργία Οριστικής Διαγραφής (ΑΦΑΙΡΕΣΗ από το choristData)
    function permanentlyDeleteChorist(choristToDelete) {
        if (confirm(`ΕΙΣΤΕ ΣΙΓΟΥΡΟΙ; Αυτή η ενέργεια ΔΕΝ αναιρείται. Θέλετε να διαγράψετε οριστικά τον/την ${choristToDelete.fullName};`)) {
            // Βρίσκουμε τον πραγματικό δείκτη στο ΑΦΙΛΤΡΑΡΙΣΤΟ choristData
            const indexInMainArray = choristData.findIndex(c => c === choristToDelete);

            if (indexInMainArray > -1) {
                // Διαγραφή του χορωδού από τον πίνακα ενεργών χορωδών (choristData)
                choristData.splice(indexInMainArray, 1); 
                saveData(); // Αποθήκευση στον localStorage
                
                // Επαναδημιουργία του πίνακα διατηρώντας το τρέχον φίλτρο
                const filteredData = filterTable(); 
                renderTable(filteredData); // Επαναδημιουργία του πίνακα με τα φίλτρα
            }
        }
    }


    // Φάση 2: Επεξεργασία χορωδού
    function editChorist(chorist, index) {
        if (!fullNameInput) return;
        fullNameInput.value = chorist.fullName;
        gradeInput.value = chorist.grade;
        sectionInput.value = chorist.section;
        sopranoCheckbox.checked = chorist.soprano;
        altoCheckbox.checked = chorist.alto;
        ratingInput.value = chorist.rating;
        soloCheckbox.checked = chorist.solo;
        notesTextarea.value = chorist.notes;

        // Βρίσκουμε τον πραγματικό δείκτη στον κύριο πίνακα για την επεξεργασία
        editingIndex = choristData.findIndex(c => c.fullName === chorist.fullName && c.grade === chorist.grade); // Επειδή ο index που περνιέται εδώ μπορεί να είναι του φιλτραρισμένου πίνακα

        document.getElementById('save-btn').textContent = 'Ενημέρωση';

        // Μεταφορά στη φάση 1
        phase2Section.classList.add('hidden');
        phase1Section.classList.remove('hidden');
    }

    // ΝΕΑ ΛΟΓΙΚΗ: Απευθείας Δημιουργία αρχείου Excel (.xls) από την Phase 2
    if (exportExcelBtnDirect) {
        exportExcelBtnDirect.addEventListener('click', () => {
            // Φιλτράρουμε μόνο τους ενεργούς (χρησιμοποιούμε choristData)
            const filteredChorists = filterTable().filter(chorist => choristData.includes(chorist)); 

            if (filteredChorists.length === 0) {
                 alert('Δεν βρέθηκαν χορωδοί με τα τρέχοντα κριτήρια αναζήτησης για εξαγωγή.');
                 return;
            }

            // 1. Δημιουργία των γραμμών του πίνακα HTML
            const tableRows = filteredChorists.map((c, index) => {
                const sopranoText = c.soprano ? 'Σοπράνο' : '';
                const altoText = c.alto ? 'Άλτο' : '';
                const voiceCategory = [sopranoText, altoText].filter(Boolean).join('/'); 
                const soloText = c.solo ? 'ΝΑΙ' : 'ΟΧΙ';
                
                // Δημιουργία της γραμμής HTML
                return `
                    <tr>
                        <td style="text-align: center;">${index + 1}</td>
                        <td>${c.fullName}</td>
                        <td style="text-align: center;">${c.grade}</td>
                        <td style="text-align: center;">${c.section}</td>
                        <td>${voiceCategory}</td>
                        <td style="text-align: center;">${c.rating}</td>
                        <td style="text-align: center;">${soloText}</td>
                        <td>${c.notes}</td>
                    </tr>
                `;
            }).join('');

            // 2. Δημιουργία ολόκληρου του περιεχομένου του αρχείου XLS (HTML)
            const docContent = `
                <html>
                    <head>
                        <meta charset="UTF-8">
                    </head>
                    <body>
                        <h1>Λίστα Χορωδών (Φιλτραρισμένα Δεδομένα)</h1>
                        <div style="font-family: sans-serif; font-size: 10pt;">
                            <table border="1" style="border-collapse: collapse; font-size: 10pt;">
                                <thead>
                                    <tr style="background-color: #f2f2f2;">
                                        <th>Α/Α</th>
                                        <th>Ονοματεπώνυμο</th>
                                        <th>Τάξη</th>
                                        <th>Τμήμα</th>
                                        <th>Κατηγορία Φωνής</th>
                                        <th>Βαθμολογία Φωνής</th>
                                        <th>Σόλο</th>
                                        <th>Παρατηρήσεις</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${tableRows}
                                </tbody>
                            </table>
                        </div>
                    </body>
                </html>`;
            
            // 3. Δημιουργία Blob με τον κατάλληλο MIME type για αρχείο XLS
            const blob = new Blob([docContent], {
                type: 'application/vnd.ms-excel' // MIME type για παλαιό Excel (.xls)
            });
            
            // 4. Εξαγωγή του αρχείου
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = 'Χορωδοί_Φιλτραρισμένοι.xls'; // Επέκταση .xls
            link.click();
            alert(`Εξήχθησαν επιτυχώς ${filteredChorists.length} εγγραφές σε αρχείο XLS!`);
        });
    }

    // Βοηθητική συνάρτηση αποθήκευσης δεδομένων στον Local Storage
    function saveData() {
        localStorage.setItem('choristData', JSON.stringify(choristData));
        localStorage.setItem('deletedChorists', JSON.stringify(deletedChorists));
    }

    // Αρχική φόρτωση
    populateSchoolYears();
    renderTable();
});
