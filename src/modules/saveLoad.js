(() => {
    function initSaveLoadModule() {
        const saveButton = document.getElementById('saveProjectBtn');
        const loadButton = document.getElementById('loadProjectBtn');
        const fileInput = document.getElementById('projectFileInput');

        if (!saveButton || !loadButton || !fileInput) {
            console.error('Save/Load module controls not found');
            return;
        }

        saveButton.addEventListener('click', () => {
            document.dispatchEvent(new CustomEvent('saveLoad:saveRequested'));
        });

        loadButton.addEventListener('click', () => {
            fileInput.click();
        });

        fileInput.addEventListener('change', () => {
            const file = fileInput.files && fileInput.files[0];
            if (!file) {
                return;
            }

            document.dispatchEvent(new CustomEvent('saveLoad:loadRequested', {
                detail: { file },
            }));

            fileInput.value = '';
        });
    }

    initSaveLoadModule();
})();
