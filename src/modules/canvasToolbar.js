(() => {
    function initCanvasToolbar() {
        document.getElementById('rotateBtn').addEventListener('click', () => {
            document.dispatchEvent(new CustomEvent('canvas:rotateBlock'));
        });

        document.getElementById('deleteBtn').addEventListener('click', () => {
            document.dispatchEvent(new CustomEvent('canvas:deleteBlock'));
        });

        document.getElementById('clearCanvasBtn').addEventListener('click', () => {
            document.dispatchEvent(new CustomEvent('canvas:clearCanvas'));
        });

        document.getElementById('gridSize').addEventListener('change', (e) => {
            document.dispatchEvent(new CustomEvent('canvas:gridSizeChanged', {
                detail: { gridSize: parseInt(e.target.value) }
            }));
        });

        document.getElementById('scale').addEventListener('input', (e) => {
            document.getElementById('scaleValue').textContent = parseFloat(e.target.value).toFixed(1) + 'x';
            document.dispatchEvent(new CustomEvent('canvas:scaleChanged', {
                detail: { scale: parseFloat(e.target.value) }
            }));
        });

        document.getElementById('backgroundColor').addEventListener('input', (e) => {
            document.dispatchEvent(new CustomEvent('canvasToolbar:backgroundColorChanged', {
                detail: { color: e.target.value }
            }));
        });

        document.getElementById('padColor').addEventListener('input', (e) => {
            document.dispatchEvent(new CustomEvent('canvasToolbar:padColorChanged', {
                detail: { color: e.target.value }
            }));
        });
    }

    initCanvasToolbar();
})();
