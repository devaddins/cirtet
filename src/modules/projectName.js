(() => {
    function initProjectName() {
        const projectNameInput = document.getElementById('projectName');
        if (!projectNameInput) {
            console.error('Project name input not found');
            return;
        }

        projectNameInput.addEventListener('change', () => {
            document.dispatchEvent(new CustomEvent('projectName:changed', {
                detail: {
                    projectName: projectNameInput.value,
                },
            }));
        });

        document.addEventListener('projectName:set', (event) => {
            const nextName = event.detail?.projectName ?? '';
            projectNameInput.value = nextName;
        });
    }

    initProjectName();
})();
