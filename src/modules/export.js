(() => {
    function initExportModule() {
        const exportSvgButton = document.getElementById('exportSvgBtn');
        const exportPngButton = document.getElementById('exportPngBtn');

        if (!exportSvgButton || !exportPngButton) {
            console.error('Export module controls not found');
            return;
        }

        exportSvgButton.addEventListener('click', () => {
            document.dispatchEvent(new CustomEvent('export:svgRequested'));
        });

        exportPngButton.addEventListener('click', () => {
            document.dispatchEvent(new CustomEvent('export:pngRequested'));
        });
    }

    initExportModule();
})();
