# Circuit Block Game

**Version 1.0.0**

A Manhattan-style circuit board layout application for designing copper clad layouts. Define blocks, place pads, arrange them on a canvas, and export your design for "fabrication".

## Overview

Circuit Block Game allows you to create custom circuit board layouts using a Manhattan-style approach. Design is visual and intuitive—define rectangular blocks with copper pads, drag them onto a canvas, rotate and position them precisely, then export your layout for PCB "fabrication". Perfect for creating layouts that can be printed, transferred to copper board, and manufactured using milling or etching techniques. By "milling or etching" I mean grab your Dremel and a dust mask and get busy cutting away anything except the pads.

## Features

### Project Management
- **Project Naming**: Name your projects for easy organization
- **Save/Load Projects**: Export complete projects as JSON files including:
  - All block definitions with pads
  - Canvas layout with block positions and rotations
  - Grid and zoom settings
- **Auto-sanitized Filenames**: Project names are automatically sanitized for file downloads

### Block Definition
- **Custom Blocks**: Create rectangular blocks with custom dimensions (mm)
- **Color Coding**: Assign colors to blocks for easy visual identification
- **Block Library**: Maintain a reusable library of block definitions
- **Block Editing**: Edit blocks to add, move, or remove pads

### Pad Management
- **5mm × 5mm Pads**: Works for me might make this configurable in the future but for now it's fixed size pads
- **Visual Pad Editor**: Interactive canvas-based pad placement
- **Pad Placement**: Click to place pads within blocks
- **Pad Movement**: Drag pads to reposition them
- **Pad Selection**: Click pads to select (highlighted in orange)
- **Edge Snapping**: Optional automatic snapping to block edges (5mm threshold)
- **Pad Deletion**: Remove individual pads or clear all pads

### Canvas Layout
- **300mm × 200mm Canvas**: Big workspace
- **Drag & Drop**: Drag blocks from library directly onto canvas
- **Block Selection**: Click blocks to select (highlighted in red)
- **Block Movement**: Drag selected blocks to reposition
- **Block Rotation**: Rotate blocks in 15° increments (right-click or button)
- **Grid System**: Configurable grid (default 5mm) for alignment
- **Canvas Zoom**: Scale from 0.5x to 3x for detailed work
- **Canvas Panning**: Click and drag to pan the canvas
- **Visual Feedback**: Real-time coordinate display and selection info

### Horizontal Toolbar
- **Minimalist Design**: Icon-based toolbar above canvas
- **Quick Access Tools**:
  - Rotate selected block
  - Delete selected block
  - Clear entire canvas
- **Grid Controls**: Adjust grid size on the fly
- **Zoom Controls**: Slider with real-time zoom level display

### Export Options
- **SVG Export**: Vector format for high-quality printing and CAD import
- **PNG Export**: Raster format for documentation and sharing
- **All exports include**: Blocks, pads, rotations, and colors

## Getting Started

### Installation

1. Clone or download this repository
2. Install Node.js if not already installed
3. Navigate to the project directory

### Running the Application

```bash
node server.js
```

The application will start on `http://localhost:3000`, just open it in your web browser.

### Quick Start Guide

1. **Name Your Project**: Enter a project name at the top of the control panel
2. **Define Blocks**: 
   - Enter block name, width, height, and color
   - Click "Add Block to Library"
3. **Add Pads**:
   - Click the edit button on any block
   - Click within the block preview to place pads
   - Drag pads to reposition (edge snapping enabled by default)
   - Click a pad to select it for deletion
4. **Build Layout**:
   - Drag blocks from library onto canvas
   - Click blocks to select them
   - Drag selected blocks to move
   - Right-click or use toolbar to rotate
5. **Export**:
   - Save project for later editing
   - Export as SVG or PNG for fabrication
   - Print directly for transfer to PCB

## Technical Details

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Canvas Rendering**: HTML5 Canvas API
- **No External Dependencies**: Pure web technologies
- **Browser Support**: Modern browsers (Chrome, Firefox, Safari, Edge)

## File Format

Projects are saved as JSON files with the following structure:

```json
{
  "version": "1.0.0",
  "timestamp": "2026-03-02T...",
  "projectName": "My Circuit Board",
  "blocks": [...],
  "placedBlocks": [...],
  "gridSize": 5
}
```

## Version History

**1.0.0** - Initial Release
- Complete block and pad management system
- Canvas with zoom, pan, and grid
- Save/load project functionality
- Export to SVG, PNG, and print
- Horizontal toolbar interface
- Edge snapping for precise pad placement

## License

Copyright (c) 2026 Ben McGee kf0agp.com - All rights reserved.

This project is open source and available for use by anyone but there is not warranty of any kind. Feel free to modify as needed for your projects. Please credit the original author if you use or build upon this work. Please don't distribute this code as part of a commercial product without permission.


## Contributing

Contributions are welcome! If you have ideas for new features, improvements, or bug fixes, please submit a pull request or open an issue. 


## AI

This project **is** developed with AI tools.
