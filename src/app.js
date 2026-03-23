async function loadModules() {
    const elementsToLoad = document.querySelectorAll('[data-load]');
    const cacheBustToken = encodeURIComponent(SANITIZED_APP_VERSION);

    for (const element of elementsToLoad) {
        const moduleName = element.getAttribute('data-load');
        const htmlPath = `modules/${moduleName}.html?v=${cacheBustToken}`;
        const jsPath = `modules/${moduleName}.js?v=${cacheBustToken}`;

        try {
            const htmlResponse = await fetch(htmlPath);
            if (!htmlResponse.ok) {
                throw new Error(`Failed to load module HTML: ${htmlPath}`);
            }
            const html = await htmlResponse.text();
            element.innerHTML = html;

            const script = document.createElement('script');
            script.src = jsPath;
            document.body.appendChild(script);
        } catch (error) {
            console.error(error);
            element.innerHTML = `<p>Error loading module: ${moduleName}</p>`;
        }
    }
}

// used for cache breaking by the module loader
function sanitizeAppVersion(version) {
    return String(version ?? '')
        .trim()
        .replace(/[^a-zA-Z0-9._-]/g, '_') || '0';
}

// app version for save/load and cache breaking
const APP_VERSION = '1.0.0';
const SANITIZED_APP_VERSION = sanitizeAppVersion(APP_VERSION);
const PAD_SIZE_MM = 5; // default pad size in mm

const appState = {
    blocks: [], // block library
    placedBlocks: [], // block on the canvas
    selectedBlockId: null, // selected block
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
    scale: 1, // zoom level
    gridSize: 5, // mm per grid cell
    projectName: '', // project name 
    canvas: null,
    ctx: null,
    hasUnsavedChanges: false, // dirty/clean flag 
    backgroundColor: '#ffffff', // project-wide background color
    padColor: '#ff6b6b', // project-wide pad color
};

class Block {
    constructor(id, name, width, height) {
        this.id = id;
        this.name = name;
        this.width = width; // in mm
        this.height = height; // in mm
        this.pads = []; // array of {x, y} pad location
    }
}

class PlacedBlock extends Block {
    constructor(id, name, width, height, x, y, rotation = 0) {
        super(id, name, width, height);
        this.x = x; // position in mm
        this.y = y;
        this.rotation = rotation; // in degrees
        this.uuid = Math.random().toString(36).substring(7);
    }

    rotateBy(degrees) {
        this.rotation = (this.rotation + degrees) % 360;
    }

    getEffectiveDimensions() {
        const radians = (this.rotation % 180);
        if (radians === 0 || radians === 180) {
            return { width: this.width, height: this.height };
        } else if (radians === 90 || radians === 270) {
            return { width: this.height, height: this.width };
        } else {
            const rad = (this.rotation * Math.PI) / 180;
            const cos = Math.abs(Math.cos(rad));
            const sin = Math.abs(Math.sin(rad));
            return {
                width: this.width * cos + this.height * sin,
                height: this.width * sin + this.height * cos,
            };
        }
    }
}

async function init() {
    await loadModules();
    setupControlPanelSections();
    setupEventListeners();
    setupBeforeUnloadHandler();
    syncBlockLibrary();
    notifyCanvasStateUpdated();
}

function setupControlPanelSections() {
    const controlPanel = document.querySelector('.control-panel');
    if (!controlPanel) {
        return;
    }

    const sections = controlPanel.querySelectorAll('section');
    sections.forEach((section, index) => {
        if (section.dataset.collapsibleInitialized === 'true') {
            return;
        }

        const heading = section.querySelector('h2');
        if (!heading) {
            return;
        }

        const title = (heading.textContent || '').trim() || `Section ${index + 1}`;
        const content = document.createElement('div');
        content.className = 'control-panel-section-content';
        content.id = `controlPanelSectionContent-${index + 1}`;

        while (heading.nextSibling) {
            content.appendChild(heading.nextSibling);
        }

        const toggleButton = document.createElement('button');
        toggleButton.type = 'button';
        toggleButton.className = 'control-panel-section-toggle';
        toggleButton.setAttribute('aria-expanded', 'true');
        toggleButton.setAttribute('aria-controls', content.id);
        toggleButton.innerHTML = `
            <span class="control-panel-section-title">${title}</span>
            <span class="control-panel-section-icon" aria-hidden="true"><img src="images/toggle.svg" alt="" width="12" height="12"></span>
        `;

        toggleButton.addEventListener('click', () => {
            const isCollapsed = section.classList.toggle('is-collapsed');
            toggleButton.setAttribute('aria-expanded', String(!isCollapsed));
        });

        heading.remove();
        section.prepend(toggleButton);
        section.appendChild(content);
        section.dataset.collapsibleInitialized = 'true';
    });
}

// everything is event driven
// the only rule is that a module can only update itself
// if it needs to update another module it must dispatch an event
function setupEventListeners() {
    // define block
    document.addEventListener('defineBlock:createRequested', handleDefineBlockCreateRequested);

    // project name
    document.addEventListener('projectName:changed', handleProjectNameChanged);

    // block library
    document.addEventListener('blockLibrary:editRequested', handleBlockEditRequested);
    document.addEventListener('blockLibrary:copyRequested', handleBlockCopyRequested);
    document.addEventListener('blockLibrary:deleteRequested', handleBlockDeleteRequested);
    document.addEventListener('blocks:refreshRequested', syncBlockLibrary);

    // block editor
    document.addEventListener('blockEditor:stateChanged', handleBlockEditorStateChanged);
    document.addEventListener('blockEditor:nameChanged', handleBlockEditorNameChanged);

    // canvas
    document.addEventListener('canvas:blockPlaced', handleCanvasBlockPlaced);
    document.addEventListener('canvas:blockMoved', handleCanvasBlockMoved);
    document.addEventListener('canvas:blockRotated', handleCanvasBlockRotated);
    document.addEventListener('canvas:blockDeleted', handleCanvasBlockDeleted);
    document.addEventListener('canvas:blockSelected', handleCanvasBlockSelected);
    document.addEventListener('canvas:canvasCleared', handleCanvasCleared);
    document.addEventListener('canvas:needsRedraw', handleCanvasNeedsRedraw);

    // canvas toolbar
    document.addEventListener('canvasToolbar:backgroundColorChanged', handleBackgroundColorChanged);
    document.addEventListener('canvasToolbar:padColorChanged', handlePadColorChanged);

    // export
    document.addEventListener('export:svgRequested', exportSvg);
    document.addEventListener('export:pngRequested', exportPng);

    // save/load
    document.addEventListener('saveLoad:saveRequested', saveProjectFile);
    document.addEventListener('saveLoad:loadRequested', loadProjectFile);
}

function markDirty() {
    appState.hasUnsavedChanges = true;
}

function markClean() {
    appState.hasUnsavedChanges = false;
}

function setupBeforeUnloadHandler() {
    window.addEventListener('beforeunload', (e) => {
        if (appState.hasUnsavedChanges) {
            e.preventDefault();
            return '';
        }
    });
}

function handleDefineBlockCreateRequested(event) {
    const { name, width, height } = event.detail || {};
    if (!name || width <= 0 || height <= 0) {
        return;
    }

    const block = new Block(
        Math.random().toString(36).substring(7),
        name,
        width,
        height
    );

    appState.blocks.push(block);
    syncBlockLibrary();
    markDirty();
    drawCanvas();
}

function handleProjectNameChanged(event) {
    appState.projectName = event.detail?.projectName || '';
    markDirty();
}

function getSerializableBlocks() {
    return appState.blocks.map((block) => ({
        id: block.id,
        name: block.name,
        width: block.width,
        height: block.height,
        pads: block.pads.map((pad) => ({ x: pad.x, y: pad.y })),
    }));
}

function syncBlockLibrary() {
    document.dispatchEvent(new CustomEvent('blocks:updated', {
        detail: {
            blocks: getSerializableBlocks(),
        },
    }));
}

function handleBlockEditRequested(event) {
    const blockId = event.detail?.blockId;
    const block = appState.blocks.find((b) => b.id === blockId);
    if (!block) {
        return;
    }

    document.dispatchEvent(new CustomEvent('blockEditor:openRequested', {
        detail: {
            block: {
                id: block.id,
                name: block.name,
                width: block.width,
                height: block.height,
                pads: block.pads.map(pad => ({ x: pad.x, y: pad.y })),
            },
        },
    }));
}

function handleBlockDeleteRequested(event) {
    const blockId = event.detail?.blockId;
    if (!blockId) {
        return;
    }

    appState.blocks = appState.blocks.filter((b) => b.id !== blockId);
    markDirty();
    syncBlockLibrary();
}

function buildSuggestedCopyName(blockName) {
    const name = String(blockName || '');
    const match = name.match(/^(.*?)(\d+)$/);

    if (!match) {
        return `${name} Copy`;
    }

    const [, prefix, numberText] = match;
    const incremented = String(parseInt(numberText, 10) + 1).padStart(numberText.length, '0');
    return `${prefix}${incremented}`;
}

function handleBlockCopyRequested(event) {
    const blockId = event.detail?.blockId;
    if (!blockId) {
        return;
    }

    const sourceBlock = appState.blocks.find((b) => b.id === blockId);
    if (!sourceBlock) {
        return;
    }

    const suggestedName = buildSuggestedCopyName(sourceBlock.name);
    const newNameInput = prompt('Enter name for copied block:', suggestedName);

    if (newNameInput === null) {
        return;
    }

    const newName = newNameInput.trim();
    if (!newName) {
        alert('Please enter a block name');
        return;
    }

    const copiedBlock = new Block(
        Math.random().toString(36).substring(7),
        newName,
        sourceBlock.width,
        sourceBlock.height
    );
    copiedBlock.pads = sourceBlock.pads.map((pad) => ({ x: pad.x, y: pad.y }));

    appState.blocks.push(copiedBlock);
    markDirty();
    syncBlockLibrary();
    drawCanvas();
}

function handleBlockEditorStateChanged(event) {
    const { blockId, pads } = event.detail || {};
    if (!blockId || !pads) {
        return;
    }

    const block = appState.blocks.find((b) => b.id === blockId);
    if (block) {
        block.pads = pads.map(pad => ({ x: pad.x, y: pad.y }));
        markDirty();
        syncBlockLibrary();
        document.dispatchEvent(new CustomEvent('canvas:needsRedraw'));
    }
}

function handleBlockEditorNameChanged(event) {
    const { blockId, name } = event.detail || {};
    if (!blockId || !name) {
        return;
    }

    const block = appState.blocks.find((b) => b.id === blockId);
    if (block) {
        block.name = name;
        markDirty();
        syncBlockLibrary();
        document.dispatchEvent(new CustomEvent('canvas:needsRedraw'));
    }
}

function handleCanvasBlockPlaced(event) {
    const { blockId, x, y } = event.detail || {};
    const block = appState.blocks.find((b) => b.id === blockId);
    if (!block) {
        return;
    }

    const placedBlock = new PlacedBlock(
        block.id,
        block.name,
        block.width,
        block.height,
        x - block.width / 2,
        y - block.height / 2,
        0
    );
    placedBlock.pads = block.pads.map(pad => ({ x: pad.x, y: pad.y }));

    appState.placedBlocks.push(placedBlock);
    appState.selectedBlockId = placedBlock.uuid;
    markDirty();
    notifyCanvasStateUpdated();
}

function handleCanvasBlockMoved(event) {
    const { uuid, x, y } = event.detail || {};
    const block = appState.placedBlocks.find((b) => b.uuid === uuid);
    if (block) {
        block.x = x;
        block.y = y;
        markDirty();
        notifyCanvasStateUpdated();
    }
}

function handleCanvasBlockRotated(event) {
    const { uuid, rotation } = event.detail || {};
    const block = appState.placedBlocks.find((b) => b.uuid === uuid);
    if (block) {
        block.rotation = rotation;
        markDirty();
        notifyCanvasStateUpdated();
    }
}

function handleCanvasBlockDeleted(event) {
    const { uuid } = event.detail || {};
    appState.placedBlocks = appState.placedBlocks.filter((b) => b.uuid !== uuid);
    if (appState.selectedBlockId === uuid) {
        appState.selectedBlockId = null;
    }
    markDirty();
    notifyCanvasStateUpdated();
}

function handleCanvasBlockSelected(event) {
    const { uuid } = event.detail || {};
    appState.selectedBlockId = uuid || null;
    notifyCanvasStateUpdated();
}

function handleCanvasCleared() {
    appState.placedBlocks = [];
    appState.selectedBlockId = null;
    markDirty();
    notifyCanvasStateUpdated();
}

function handleCanvasNeedsRedraw() {
    notifyCanvasStateUpdated();
}

function handleBackgroundColorChanged(event) {
    appState.backgroundColor = event.detail?.color || '#ffffff';
    markDirty();
    notifyCanvasStateUpdated();
}

function handlePadColorChanged(event) {
    appState.padColor = event.detail?.color || '#ff6b6b';
    markDirty();
    notifyCanvasStateUpdated();
}

function notifyCanvasStateUpdated() {
    const selectedBlock = appState.placedBlocks.find((b) => b.uuid === appState.selectedBlockId);

    document.dispatchEvent(new CustomEvent('canvas:stateUpdated', {
        detail: {
            placedBlocks: appState.placedBlocks.map((block) => ({
                id: block.id,
                name: block.name,
                width: block.width,
                height: block.height,
                x: block.x,
                y: block.y,
                rotation: block.rotation,
                uuid: block.uuid,
                pads: block.pads.map(pad => ({ x: pad.x, y: pad.y })),
            })),
            selectedBlockId: appState.selectedBlockId,
            selectedBlockInfo: selectedBlock ? `Selected: ${selectedBlock.name} (${selectedBlock.rotation}°)` : 'No block selected',
            gridSize: appState.gridSize,
            backgroundColor: appState.backgroundColor,
            padColor: appState.padColor,
        },
    }));
}

function exportSvg() {
    const canvas = document.getElementById('boardCanvas');
    if (!canvas) {
        return;
    }

    let svg = `<svg width="${canvas.width}" height="${canvas.height}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect width="100%" height="100%" fill="${appState.backgroundColor}"/>`;

    appState.placedBlocks.forEach((block) => {
        const mmToPixels = 10;
        const x = block.x * mmToPixels;
        const y = block.y * mmToPixels;
        const width = block.width * mmToPixels;
        const height = block.height * mmToPixels;
        const centerX = x + width / 2;
        const centerY = y + height / 2;

        svg += `
            <g transform="translate(${centerX}, ${centerY}) rotate(${block.rotation})">
                <rect x="${-width / 2}" y="${-height / 2}" width="${width}" height="${height}" 
                      fill="#e0e0e0" stroke="#333" stroke-width="2"/>
                
                <!-- Pads -->`;

        if (block.pads && block.pads.length > 0) {
            const padSize = PAD_SIZE_MM * mmToPixels;
            block.pads.forEach((pad) => {
                const padX = (pad.x - block.width / 2) * mmToPixels;
                const padY = (pad.y - block.height / 2) * mmToPixels;
                svg += `
                <rect x="${padX - padSize / 2}" y="${padY - padSize / 2}" width="${padSize}" height="${padSize}" 
                      fill="${appState.padColor}" stroke="#c92a2a" stroke-width="1"/>`;
            });
        }

        svg += `
                <text x="0" y="0" text-anchor="middle" dominant-baseline="middle" font-size="12" font-weight="bold">
                    ${block.name}
                </text>
            </g>
        `;
    });

    svg += `</svg>`;

    downloadFile(svg, 'circuit-layout.svg', 'image/svg+xml');
}

function exportPng() {
    const canvas = document.getElementById('boardCanvas');
    if (!canvas) {
        return;
    }

    const link = document.createElement('a');
    link.download = 'circuit-layout.png';
    link.href = canvas.toDataURL();
    link.click();
}

function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}

function sanitizeFilename(filename) {
    return filename
        .replace(/[\/\\:*?"<>|]/g, '_')
        .replace(/^\s+|\s+$/g, '')
        .replace(/^\.+|\.+$/g, '')
        .replace(/\s+/g, '_')
        .replace(/_+/g, '_')
        .substring(0, 200);
}

function saveProjectFile() {
    const projectName = appState.projectName.trim();
    if (!projectName) {
        alert('Please enter a project name before saving');
        return;
    }
    const projectData = saveProjectData(projectName);
    const json = JSON.stringify(projectData, null, 2);
    const sanitizedName = sanitizeFilename(projectName);
    downloadFile(json, `${sanitizedName}.json`, 'application/json');
    markClean();
}


function loadProjectFile(event) {
    const file = event.detail?.file;
    if (!file) {
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        let projectData;
        try {
            projectData = JSON.parse(event.target.result);

            if (!projectData.version) {
                throw new Error('Invalid project file: missing version');
            }

            loadProjectData(projectData);
        } catch (error) {
            alert(`Error loading project: ${error.message}`);
            return;
        }

        syncBlockLibrary();
        notifyCanvasStateUpdated();
        markClean();
    };
    reader.readAsText(file);
}

function loadProjectData(projectData) {
    appState.blocks = [];
    appState.placedBlocks = [];
    appState.selectedBlockId = null;
    appState.projectName = projectData.projectName || '';

    document.dispatchEvent(new CustomEvent('projectName:set', {
        detail: {
            projectName: appState.projectName,
        },
    }));

    if (projectData.gridSize) {
        appState.gridSize = projectData.gridSize;
        document.getElementById('gridSize').value = projectData.gridSize;
    }

    if (projectData.backgroundColor) {
        appState.backgroundColor = projectData.backgroundColor;
        document.getElementById('backgroundColor').value = projectData.backgroundColor;
    }

    if (projectData.padColor) {
        appState.padColor = projectData.padColor;
        document.getElementById('padColor').value = projectData.padColor;
    }

    if (projectData.blocks && Array.isArray(projectData.blocks)) {
        projectData.blocks.forEach(blockData => {
            const block = new Block(blockData.id, blockData.name, blockData.width, blockData.height);
            if (blockData.pads) {
                block.pads = blockData.pads.map(pad => ({ x: pad.x, y: pad.y }));
            }
            appState.blocks.push(block);
        });
    }

    if (projectData.placedBlocks && Array.isArray(projectData.placedBlocks)) {
        projectData.placedBlocks.forEach(blockData => {
            const placedBlock = new PlacedBlock(blockData.id, blockData.name, blockData.width, blockData.height, blockData.x, blockData.y, blockData.rotation);
            placedBlock.uuid = blockData.uuid;
            if (blockData.pads) {
                placedBlock.pads = blockData.pads.map(pad => ({ x: pad.x, y: pad.y }));
            }
            appState.placedBlocks.push(placedBlock);
        });
    }
}

function saveProjectData(projectName) {
    const projectData = {
        version: APP_VERSION,
        timestamp: new Date().toISOString(),
        projectName: projectName,
        blocks: appState.blocks.map(block => ({
            id: block.id,
            name: block.name,
            width: block.width,
            height: block.height,
            pads: block.pads.map(pad => ({ x: pad.x, y: pad.y }))
        })),
        placedBlocks: appState.placedBlocks.map(block => ({
            id: block.id,
            name: block.name,
            width: block.width,
            height: block.height,
            x: block.x,
            y: block.y,
            rotation: block.rotation,
            uuid: block.uuid,
            pads: block.pads.map(pad => ({ x: pad.x, y: pad.y }))
        })),
        gridSize: appState.gridSize,
        backgroundColor: appState.backgroundColor,
        padColor: appState.padColor
    };
    return projectData;
}
