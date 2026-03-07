(() => {
    document.addEventListener('blockEditor:openRequested', (event) => {
        const blockData = event.detail?.block;
        if (!blockData) {
            console.error('Block data not provided');
            return;
        }
        openBlockEditor(blockData);
    });

    function openBlockEditor(block) {
        const template = document.getElementById('blockEditorTemplate');
        if (!template) {
            console.error('Block editor template not found');
            return;
        }

        const modal = template.content.firstElementChild.cloneNode(true);
        const canvasSize = 200;
        const scale = canvasSize / Math.max(block.width, block.height);

        let selectedPadIndex = -1;
        let isDraggingPad = false;
        let didDragPad = false;
        let snapToEdges = true;
        const snapThreshold = PAD_SIZE_MM;

        const title = modal.querySelector('.block-editor-title');
        const canvas = modal.querySelector('#blockEditorCanvas');
        const padsTitle = modal.querySelector('#blockEditorPadsTitle');
        const padsList = modal.querySelector('#blockEditorPadsList');
        const snapCheckbox = modal.querySelector('#snapToEdgesCheckbox');
        const snapLabel = modal.querySelector('#snapToEdgesLabel');
        const nameInput = modal.querySelector('#blockEditorNameInput');

        nameInput.value = block.name;
        canvas.width = canvasSize;
        canvas.height = canvasSize;
        snapCheckbox.checked = snapToEdges;
        snapLabel.textContent = `Snap to edges (${snapThreshold}mm)`;

        document.body.appendChild(modal);

        const ctx = canvas.getContext('2d');

        function updatePadsTitle() {
            padsTitle.textContent = `Pads (${block.pads.length})`;
        }

        function drawBlockPreview() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = '#e0e0e0';
            const blockWidth = block.width * scale;
            const blockHeight = block.height * scale;
            const offsetX = (canvas.width - blockWidth) / 2;
            const offsetY = (canvas.height - blockHeight) / 2;

            ctx.fillRect(offsetX, offsetY, blockWidth, blockHeight);
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 2;
            ctx.strokeRect(offsetX, offsetY, blockWidth, blockHeight);

            const padSize = PAD_SIZE_MM * scale;
            block.pads.forEach((pad, index) => {
                const padX = offsetX + pad.x * scale;
                const padY = offsetY + pad.y * scale;

                const isSelected = index === selectedPadIndex;
                ctx.fillStyle = isSelected ? '#ffa500' : '#ff6b6b';
                ctx.fillRect(padX - padSize / 2, padY - padSize / 2, padSize, padSize);
                ctx.strokeStyle = isSelected ? '#ff8c00' : '#c92a2a';
                ctx.lineWidth = isSelected ? 2 : 1;
                ctx.strokeRect(padX - padSize / 2, padY - padSize / 2, padSize, padSize);

                ctx.fillStyle = '#fff';
                ctx.font = 'bold 8px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(index + 1, padX, padY);
            });
        }

        function getPadAtPoint(canvasX, canvasY) {
            const blockWidth = block.width * scale;
            const blockHeight = block.height * scale;
            const offsetX = (canvas.width - blockWidth) / 2;
            const offsetY = (canvas.height - blockHeight) / 2;
            const padSize = PAD_SIZE_MM * scale;

            for (let i = 0; i < block.pads.length; i++) {
                const pad = block.pads[i];
                const padX = offsetX + pad.x * scale;
                const padY = offsetY + pad.y * scale;

                const dist = Math.hypot(canvasX - padX, canvasY - padY);
                if (dist <= padSize / 2) {
                    return i;
                }
            }
            return -1;
        }

        function updatePadsList() {
            padsList.innerHTML = '';
            updatePadsTitle();

            block.pads.forEach((pad, index) => {
                const item = document.createElement('div');
                item.className = 'block-editor-pad-item';
                if (index === selectedPadIndex) {
                    item.classList.add('selected');
                }
                item.innerHTML = `
                    <span>${index + 1}. (${pad.x.toFixed(1)}, ${pad.y.toFixed(1)}) mm</span>
                    <button class="block-editor-pad-delete" data-index="${index}" title="Delete pad" aria-label="Delete pad"><img src="images/delete.svg" alt="" width="12" height="12"></button>
                `;

                item.addEventListener('click', () => {
                    selectedPadIndex = index;
                    drawBlockPreview();
                    updatePadsList();
                });

                item.querySelector('.block-editor-pad-delete').addEventListener('click', (e) => {
                    e.stopPropagation();
                    block.pads.splice(index, 1);
                    selectedPadIndex = -1;
                    document.dispatchEvent(new CustomEvent('blockEditor:stateChanged', {
                        detail: {
                            blockId: block.id,
                            pads: block.pads,
                        },
                    }));
                    drawBlockPreview();
                    updatePadsList();
                });

                padsList.appendChild(item);
            });
        }

        canvas.addEventListener('mousedown', (e) => {
            const rect = canvas.getBoundingClientRect();
            const canvasX = e.clientX - rect.left;
            const canvasY = e.clientY - rect.top;

            const padIndex = getPadAtPoint(canvasX, canvasY);
            if (padIndex !== -1) {
                selectedPadIndex = padIndex;
                isDraggingPad = true;
                didDragPad = false;
                canvas.style.cursor = 'grabbing';
                drawBlockPreview();
                updatePadsList();
                e.preventDefault();
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            if (isDraggingPad && selectedPadIndex !== -1) {
                const rect = canvas.getBoundingClientRect();
                const canvasX = e.clientX - rect.left;
                const canvasY = e.clientY - rect.top;

                const blockWidth = block.width * scale;
                const blockHeight = block.height * scale;
                const offsetX = (canvas.width - blockWidth) / 2;
                const offsetY = (canvas.height - blockHeight) / 2;

                let relX = canvasX - offsetX;
                let relY = canvasY - offsetY;

                if (relX >= 0 && relX <= blockWidth && relY >= 0 && relY <= blockHeight) {
                    if (snapToEdges) {
                        const snapThresholdPixels = snapThreshold * scale;
                        const padRadiusPixels = (PAD_SIZE_MM / 2) * scale;

                        const padLeftEdge = relX - padRadiusPixels;
                        const padRightEdge = relX + padRadiusPixels;
                        const padTopEdge = relY - padRadiusPixels;
                        const padBottomEdge = relY + padRadiusPixels;

                        const distLeftEdgeToBlockLeft = Math.abs(padLeftEdge - 0);
                        const distRightEdgeToBlockRight = Math.abs(padRightEdge - blockWidth);
                        const distTopEdgeToBlockTop = Math.abs(padTopEdge - 0);
                        const distBottomEdgeToBlockBottom = Math.abs(padBottomEdge - blockHeight);

                        if (distLeftEdgeToBlockLeft < snapThresholdPixels && padLeftEdge < 0) {
                            relX = padRadiusPixels;
                        } else if (distRightEdgeToBlockRight < snapThresholdPixels && padRightEdge > blockWidth) {
                            relX = blockWidth - padRadiusPixels;
                        }

                        if (distTopEdgeToBlockTop < snapThresholdPixels && padTopEdge < 0) {
                            relY = padRadiusPixels;
                        } else if (distBottomEdgeToBlockBottom < snapThresholdPixels && padBottomEdge > blockHeight) {
                            relY = blockHeight - padRadiusPixels;
                        }
                    }

                    const pad = block.pads[selectedPadIndex];
                    pad.x = relX / scale;
                    pad.y = relY / scale;
                    didDragPad = true;
                    document.dispatchEvent(new CustomEvent('blockEditor:stateChanged', {
                        detail: {
                            blockId: block.id,
                            pads: block.pads,
                        },
                    }));
                    drawBlockPreview();
                    updatePadsList();
                }
            } else {
                const rect = canvas.getBoundingClientRect();
                const canvasX = e.clientX - rect.left;
                const canvasY = e.clientY - rect.top;

                if (getPadAtPoint(canvasX, canvasY) !== -1) {
                    canvas.style.cursor = 'grab';
                } else {
                    canvas.style.cursor = 'crosshair';
                }
            }
        });

        canvas.addEventListener('mouseup', () => {
            isDraggingPad = false;
            canvas.style.cursor = 'crosshair';
        });

        canvas.addEventListener('mouseleave', () => {
            isDraggingPad = false;
            canvas.style.cursor = 'crosshair';
        });

        canvas.addEventListener('click', (e) => {
            if (didDragPad) {
                didDragPad = false;
                return;
            }

            const rect = canvas.getBoundingClientRect();
            const canvasX = e.clientX - rect.left;
            const canvasY = e.clientY - rect.top;

            const blockWidth = block.width * scale;
            const blockHeight = block.height * scale;
            const offsetX = (canvas.width - blockWidth) / 2;
            const offsetY = (canvas.height - blockHeight) / 2;

            if (canvasX >= offsetX && canvasX <= offsetX + blockWidth &&
                canvasY >= offsetY && canvasY <= offsetY + blockHeight) {

                const padIndex = getPadAtPoint(canvasX, canvasY);
                if (padIndex !== -1) {
                    selectedPadIndex = padIndex;
                } else {
                    const x = (canvasX - offsetX) / scale;
                    const y = (canvasY - offsetY) / scale;
                    block.pads.push({ x, y });
                    document.dispatchEvent(new CustomEvent('blockEditor:stateChanged', {
                        detail: {
                            blockId: block.id,
                            pads: block.pads,
                        },
                    }));
                }
                drawBlockPreview();
                updatePadsList();
            }
        });

        modal.querySelector('#blockEditorClearPads').addEventListener('click', () => {
            block.pads = [];
            selectedPadIndex = -1;
            document.dispatchEvent(new CustomEvent('blockEditor:stateChanged', {
                detail: {
                    blockId: block.id,
                    pads: block.pads,
                },
            }));
            drawBlockPreview();
            updatePadsList();
        });

        snapCheckbox.addEventListener('change', (e) => {
            snapToEdges = e.target.checked;
        });

        nameInput.addEventListener('input', (e) => {
            const newName = e.target.value.trim();
            if (newName) {
                block.name = newName;
                title.textContent = `Edit Block: ${block.name}`;
                document.dispatchEvent(new CustomEvent('blockEditor:nameChanged', {
                    detail: {
                        blockId: block.id,
                        name: block.name,
                    },
                }));
            }
        });

        modal.querySelector('.block-editor-close').addEventListener('click', () => closeBlockEditor(modal));
        modal.querySelector('.block-editor-overlay').addEventListener('click', () => closeBlockEditor(modal));

        modal.querySelector('#blockEditorSave').addEventListener('click', () => {
            document.dispatchEvent(new CustomEvent('blocks:refreshRequested'));
            closeBlockEditor(modal);
        });

        drawBlockPreview();
        updatePadsList();
    }

    function closeBlockEditor(modal) {
        const modalToRemove = modal || document.getElementById('blockEditorModal');
        if (modalToRemove) {
            modalToRemove.remove();
        }
    }
})();
