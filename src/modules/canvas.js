(() => {
    const canvasState = {
        canvas: null,
        ctx: null,
        placedBlocks: [],
        selectedBlockId: null,
        isDraggingSelectedBlock: false,
        isPanningCanvas: false,
        panX: 0,
        panY: 0,
        panStartClientX: 0,
        panStartClientY: 0,
        panOriginX: 0,
        panOriginY: 0,
        didPan: false,
        dragOffsetX: 0,
        dragOffsetY: 0,
        scale: 1,
        gridSize: 5,
        backgroundColor: '#ffffff',
        padColor: '#ff6b6b',
    };

    let draggedBlockData = null;

    function initCanvas() {
        setupCanvas();
        setupCanvasEventListeners();
        applyCanvasScale();
        drawCanvas();

        document.addEventListener('canvas:stateUpdated', handleStateUpdated);
    }

    function handleStateUpdated(event) {
        const { placedBlocks, selectedBlockId, selectedBlockInfo, gridSize, backgroundColor, padColor } = event.detail || {};

        if (placedBlocks) {
            canvasState.placedBlocks = placedBlocks;
        }
        if (selectedBlockId !== undefined) {
            canvasState.selectedBlockId = selectedBlockId;
        }
        if (gridSize !== undefined) {
            canvasState.gridSize = gridSize;
        }
        if (backgroundColor !== undefined) {
            canvasState.backgroundColor = backgroundColor;
        }
        if (padColor !== undefined) {
            canvasState.padColor = padColor;
        }
        if (selectedBlockInfo !== undefined) {
            const infoEl = document.getElementById('selectedBlockInfo');
            if (infoEl) {
                infoEl.textContent = selectedBlockInfo;
            }
        }

        drawCanvas();
    }

    function setupCanvas() {
        canvasState.canvas = document.getElementById('boardCanvas');
        canvasState.ctx = canvasState.canvas.getContext('2d');
        const mmToPixels = 10;
        canvasState.canvas.width = 300 * mmToPixels;
        canvasState.canvas.height = 200 * mmToPixels;
    }

    function setupCanvasEventListeners() {
        canvasState.canvas.addEventListener('mousedown', handleCanvasMouseDown);
        canvasState.canvas.addEventListener('click', handleCanvasClick);
        canvasState.canvas.addEventListener('mousemove', handleCanvasMouseMove);
        canvasState.canvas.addEventListener('mouseup', handleCanvasMouseUp);
        canvasState.canvas.addEventListener('mouseleave', handleCanvasMouseUp);
        document.addEventListener('mouseup', handleCanvasMouseUp);
        canvasState.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            handleCanvasRightClick(e);
        });

        document.addEventListener('dragstart', handleBlockDragStart);
        document.addEventListener('dragover', handleCanvasDragOver);
        document.addEventListener('drop', handleCanvasDrop);

        document.addEventListener('canvas:rotateBlock', handleRotateBlock);
        document.addEventListener('canvas:deleteBlock', handleDeleteBlock);
        document.addEventListener('canvas:clearCanvas', handleClearCanvas);
        document.addEventListener('canvas:gridSizeChanged', handleGridSizeChanged);
        document.addEventListener('canvas:scaleChanged', handleScaleChanged);
    }

    function handleRotateBlock() {
        const block = canvasState.placedBlocks.find((b) => b.uuid === canvasState.selectedBlockId);
        if (block) {
            const newRotation = (block.rotation + 15) % 360;
            document.dispatchEvent(new CustomEvent('canvas:blockRotated', {
                detail: {
                    uuid: block.uuid,
                    rotation: newRotation,
                },
            }));
        }
    }

    function handleDeleteBlock() {
        if (canvasState.selectedBlockId) {
            document.dispatchEvent(new CustomEvent('canvas:blockDeleted', {
                detail: {
                    uuid: canvasState.selectedBlockId,
                },
            }));
        }
    }

    function handleClearCanvas() {
        if (confirm('Are you sure you want to clear the canvas?')) {
            document.dispatchEvent(new CustomEvent('canvas:canvasCleared'));
        }
    }

    function handleGridSizeChanged(event) {
        canvasState.gridSize = event.detail.gridSize;
        drawCanvas();
    }

    function handleScaleChanged(event) {
        canvasState.scale = event.detail.scale;
        applyCanvasScale();
    }

    function applyCanvasScale() {
        if (!canvasState.canvas) {
            return;
        }

        canvasState.canvas.style.transform = `translate(${canvasState.panX}px, ${canvasState.panY}px) scale(${canvasState.scale})`;
        canvasState.canvas.style.transformOrigin = 'center center';
    }

    function getCanvasPointInMm(e) {
        const rect = canvasState.canvas.getBoundingClientRect();
        const scaleX = canvasState.canvas.width / rect.width;
        const scaleY = canvasState.canvas.height / rect.height;
        const pixelX = (e.clientX - rect.left) * scaleX;
        const pixelY = (e.clientY - rect.top) * scaleY;

        return {
            x: pixelX / 10,
            y: pixelY / 10,
        };
    }

    function handleCanvasClick(e) {
        if (canvasState.didPan) {
            canvasState.didPan = false;
            return;
        }

        const { x, y } = getCanvasPointInMm(e);

        const clicked = [...canvasState.placedBlocks].reverse().find((block) =>
            isPointInBlock(x, y, block)
        );

        document.dispatchEvent(new CustomEvent('canvas:blockSelected', {
            detail: {
                uuid: clicked?.uuid || null,
            },
        }));
    }

    function handleCanvasRightClick(e) {
        const { x, y } = getCanvasPointInMm(e);

        const clicked = [...canvasState.placedBlocks].reverse().find((block) =>
            isPointInBlock(x, y, block)
        );

        if (clicked) {
            document.dispatchEvent(new CustomEvent('canvas:blockSelected', {
                detail: {
                    uuid: clicked.uuid,
                },
            }));

            setTimeout(() => {
                const newRotation = (clicked.rotation + 15) % 360;
                document.dispatchEvent(new CustomEvent('canvas:blockRotated', {
                    detail: {
                        uuid: clicked.uuid,
                        rotation: newRotation,
                    },
                }));
            }, 0);
        }
    }

    function handleCanvasMouseMove(e) {
        const { x, y } = getCanvasPointInMm(e);

        if (canvasState.isDraggingSelectedBlock && canvasState.selectedBlockId) {
            const selectedBlock = canvasState.placedBlocks.find((b) => b.uuid === canvasState.selectedBlockId);
            if (selectedBlock) {
                const canvasWidthMm = canvasState.canvas.width / 10;
                const canvasHeightMm = canvasState.canvas.height / 10;

                const nextX = x - canvasState.dragOffsetX;
                const nextY = y - canvasState.dragOffsetY;

                const constrainedX = Math.max(0, Math.min(nextX, canvasWidthMm - selectedBlock.width));
                const constrainedY = Math.max(0, Math.min(nextY, canvasHeightMm - selectedBlock.height));

                document.dispatchEvent(new CustomEvent('canvas:blockMoved', {
                    detail: {
                        uuid: selectedBlock.uuid,
                        x: constrainedX,
                        y: constrainedY,
                    },
                }));
            }
        } else if (canvasState.isPanningCanvas) {
            const deltaX = e.clientX - canvasState.panStartClientX;
            const deltaY = e.clientY - canvasState.panStartClientY;

            if (Math.abs(deltaX) > 1 || Math.abs(deltaY) > 1) {
                canvasState.didPan = true;
            }

            canvasState.panX = canvasState.panOriginX + deltaX;
            canvasState.panY = canvasState.panOriginY + deltaY;
            applyCanvasScale();
        }

        document.getElementById('coordinateDisplay').textContent =
            `X: ${x.toFixed(1)}, Y: ${y.toFixed(1)}`;
    }

    function handleCanvasMouseDown(e) {
        if (e.button !== 0) {
            return;
        }

        const { x, y } = getCanvasPointInMm(e);
        const clicked = [...canvasState.placedBlocks].reverse().find((block) =>
            isPointInBlock(x, y, block)
        );

        if (!clicked || clicked.uuid !== canvasState.selectedBlockId) {
            if (canvasState.selectedBlockId === null) {
                canvasState.isPanningCanvas = true;
                canvasState.panStartClientX = e.clientX;
                canvasState.panStartClientY = e.clientY;
                canvasState.panOriginX = canvasState.panX;
                canvasState.panOriginY = canvasState.panY;
                canvasState.didPan = false;
                canvasState.canvas.style.cursor = 'grabbing';
            }
            return;
        }

        canvasState.isDraggingSelectedBlock = true;
        canvasState.dragOffsetX = x - clicked.x;
        canvasState.dragOffsetY = y - clicked.y;
        canvasState.canvas.style.cursor = 'grabbing';
    }

    function handleCanvasMouseUp() {
        if (canvasState.isDraggingSelectedBlock) {
            canvasState.isDraggingSelectedBlock = false;
            canvasState.dragOffsetX = 0;
            canvasState.dragOffsetY = 0;
        }

        if (canvasState.isPanningCanvas) {
            canvasState.isPanningCanvas = false;
        }

        canvasState.canvas.style.cursor = 'crosshair';
    }

    function handleBlockDragStart(e) {
        const blockItem = e.target.closest('.block-item');
        if (blockItem) {
            const blockId = blockItem.dataset.blockId;
            draggedBlockData = { blockId };
            e.dataTransfer.effectAllowed = 'copy';
            console.log('Drag started:', blockId);
        }
    }

    function handleCanvasDragOver(e) {
        if (draggedBlockData) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            console.log('Drag over canvas');
        }
    }

    function handleCanvasDrop(e) {
        console.log('Drop event fired, draggedBlockData:', draggedBlockData);
        if (!draggedBlockData) return;

        e.preventDefault();

        const { x, y } = getCanvasPointInMm(e);
        console.log('Drop position (mm):', x, y);

        document.dispatchEvent(new CustomEvent('canvas:blockPlaced', {
            detail: {
                blockId: draggedBlockData.blockId,
                x,
                y,
            },
        }));

        draggedBlockData = null;
        console.log('Drop completed successfully!');
    }

    function isPointInBlock(px, py, block) {
        const centerX = block.x + block.width / 2;
        const centerY = block.y + block.height / 2;
        const rad = (block.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const relX = px - centerX;
        const relY = py - centerY;

        const rotX = relX * cos + relY * sin;
        const rotY = -relX * sin + relY * cos;

        return (
            rotX >= -block.width / 2 &&
            rotX <= block.width / 2 &&
            rotY >= -block.height / 2 &&
            rotY <= block.height / 2
        );
    }

    function drawCanvas() {
        const ctx = canvasState.ctx;
        const canvas = canvasState.canvas;

        ctx.fillStyle = canvasState.backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        drawGrid(ctx, canvas.width, canvas.height);

        canvasState.placedBlocks.forEach((block) => {
            drawPlacedBlock(ctx, block, block.uuid === canvasState.selectedBlockId);
        });
    }

    function drawGrid(ctx, width, height) {
        const mmToPixels = 10;
        const gridSpacing = canvasState.gridSize * mmToPixels;

        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;

        for (let x = 0; x <= width; x += gridSpacing) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
        }

        for (let y = 0; y <= height; y += gridSpacing) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }

        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, width, height);
    }

    function drawPlacedBlock(ctx, block, isSelected) {
        const mmToPixels = 10;
        const x = block.x * mmToPixels;
        const y = block.y * mmToPixels;
        const width = block.width * mmToPixels;
        const height = block.height * mmToPixels;

        ctx.save();

        const centerX = x + width / 2;
        const centerY = y + height / 2;
        ctx.translate(centerX, centerY);
        ctx.rotate((block.rotation * Math.PI) / 180);

        ctx.fillStyle = '#e0e0e0';
        ctx.fillRect(-width / 2, -height / 2, width, height);

        ctx.strokeStyle = isSelected ? '#ff0000' : '#333';
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.strokeRect(-width / 2, -height / 2, width, height);

        if (block.pads && block.pads.length > 0) {
            const padSize = PAD_SIZE_MM * mmToPixels;

            block.pads.forEach((pad, index) => {
                const padX = (pad.x - block.width / 2) * mmToPixels;
                const padY = (pad.y - block.height / 2) * mmToPixels;

                ctx.fillStyle = canvasState.padColor;
                ctx.fillRect(padX - padSize / 2, padY - padSize / 2, padSize, padSize);
                ctx.strokeStyle = '#c92a2a';
                ctx.lineWidth = 1;
                ctx.strokeRect(padX - padSize / 2, padY - padSize / 2, padSize, padSize);
            });
        }

        if (isSelected) {
            ctx.fillStyle = '#ff0000';
            const handleSize = 5;
            ctx.fillRect(-width / 2 - handleSize / 2, -height / 2 - handleSize / 2, handleSize, handleSize);
            ctx.fillRect(width / 2 - handleSize / 2, -height / 2 - handleSize / 2, handleSize, handleSize);
            ctx.fillRect(-width / 2 - handleSize / 2, height / 2 - handleSize / 2, handleSize, handleSize);
            ctx.fillRect(width / 2 - handleSize / 2, height / 2 - handleSize / 2, handleSize, handleSize);
        }

        ctx.fillStyle = '#000';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.rotate(-(block.rotation * Math.PI) / 180);
        ctx.fillText(block.name, 0, 0);

        ctx.restore();
    }

    initCanvas();
})();
