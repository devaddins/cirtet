(() => {
    function initDefineBlock() {
        const createButton = document.getElementById('createBlockBtn');
        if (!createButton) {
            console.error('Define block controls not found');
            return;
        }

        createButton.addEventListener('click', handleCreateBlockClick);
    }

    function handleCreateBlockClick() {
        const nameInput = document.getElementById('blockName');
        const widthInput = document.getElementById('blockWidth');
        const heightInput = document.getElementById('blockHeight');
        const colorInput = document.getElementById('blockColor');

        const name = nameInput.value.trim();
        if (!name) {
            alert('Please enter a block name');
            return;
        }

        const width = parseFloat(widthInput.value);
        const height = parseFloat(heightInput.value);
        const color = colorInput.value;

        if (width <= 0 || height <= 0 || Number.isNaN(width) || Number.isNaN(height)) {
            alert('Width and height must be positive');
            return;
        }

        document.dispatchEvent(new CustomEvent('defineBlock:createRequested', {
            detail: {
                name,
                width,
                height,
                color,
            },
        }));

        nameInput.value = '';
        widthInput.value = '10';
        heightInput.value = '5';
    }

    initDefineBlock();
})();
