(() => {
    let blocks = [];

    function initBlockLibrary() {
        document.addEventListener('blocks:updated', handleBlockLibraryUpdate);

        const library = document.getElementById('blockLibrary');
        if (!library) {
            console.error('Block library container not found');
            return;
        }

        library.addEventListener('click', handleLibraryClick);
    }

    function handleBlockLibraryUpdate(event) {
        blocks = Array.isArray(event.detail?.blocks) ? event.detail.blocks : [];
        renderBlockLibrary();
    }

    function renderBlockLibrary() {
        const library = document.getElementById('blockLibrary');
        if (!library) {
            return;
        }

        library.innerHTML = '';

        blocks.forEach((block) => {
            const blockEl = document.createElement('div');
            blockEl.className = 'block-item';
            blockEl.draggable = true;
            blockEl.dataset.blockId = block.id;

            blockEl.innerHTML = `
                <div class="block-item-info">
                    <span class="block-item-name">${block.name}</span>
                    <span class="block-item-size">${block.width}×${block.height}mm</span>
                    <span class="block-item-pads" style="font-size: 10px; color: #7f8c8d;">${block.pads.length} pads</span>
                </div>
                <div class="block-item-buttons">
                    <button class="block-item-edit" data-action="edit" data-block-id="${block.id}" title="Edit pads" aria-label="Edit pads"><img src="images/edit.svg" alt="" width="14" height="14"></button>
                    <button class="block-item-copy" data-action="copy" data-block-id="${block.id}" title="Copy block" aria-label="Copy block"><img src="images/copy.svg" alt="" width="14" height="14"></button>
                    <button class="block-item-delete" data-action="delete" data-block-id="${block.id}" title="Delete block" aria-label="Delete block"><img src="images/delete.svg" alt="" width="14" height="14"></button>
                </div>
            `;

            library.appendChild(blockEl);
        });
    }

    function handleLibraryClick(event) {
        const actionButton = event.target.closest('[data-action]');
        if (!actionButton) {
            return;
        }

        event.stopPropagation();

        const blockId = actionButton.dataset.blockId;
        if (!blockId) {
            return;
        }

        const action = actionButton.dataset.action;
        if (action === 'edit') {
            document.dispatchEvent(new CustomEvent('blockLibrary:editRequested', {
                detail: { blockId },
            }));
            return;
        }

        if (action === 'delete') {
            document.dispatchEvent(new CustomEvent('blockLibrary:deleteRequested', {
                detail: { blockId },
            }));
            return;
        }

        if (action === 'copy') {
            document.dispatchEvent(new CustomEvent('blockLibrary:copyRequested', {
                detail: { blockId },
            }));
        }
    }

    initBlockLibrary();
})();
