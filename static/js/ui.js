class GraphUI {
    constructor(graph, animator) {
        this.graph = graph;
        this.animator = animator;
        this.canvas = animator.canvas;
        this.isDragging = false;
        this.dragNode = null;
        this.edgeStartNode = null;
        this.tempEdgeEnd = null;
        this.currentAlgorithm = null;
        this.currentMode = 'add-node';
        
        // Get graph ID from URL if we're editing an existing graph
        const urlParams = new URLSearchParams(window.location.search);
        const graphId = urlParams.get('id');
        
        console.log("Graph ID from URL:", graphId);
        
        if (graphId) {
            // Load graph from database
            fetch(`/api/mygraphs/${graphId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.error) {
                    throw new Error(data.error);
                }
                
                // Clear existing graph
                this.graph.clear();
                
                // Load nodes
                data.nodes.forEach(node => {
                    this.graph.addNode(node.x, node.y, node.id, node.label);
                });
                
                // Load edges
                data.edges.forEach(edge => {
                    this.graph.addEdge(edge.source, edge.target, edge.weight);
                });
                
                this.animator.clearHighlights();
                this.animator.draw();
                document.getElementById('status-bar').textContent = 'Graph loaded successfully.';
            })
            .catch(error => {
                console.error('Error loading graph:', error);
                document.getElementById('status-bar').textContent = `Error: ${error.message}`;
            });
        }
        
        this.initEventListeners();
        this.updateModeIndicator();
        
        // Track animation state
        this.animator.onAnimationStateChange = (isAnimating) => {
            this.toggleAlgorithmButtons(!isAnimating);
        };
    }
    
    toggleAlgorithmButtons(enabled) {
        const algorithmButtons = [
            'dfs-btn', 'bfs-btn', 'dijkstra-btn', 
            'prim-btn', 'kruskal-btn', 'ucs-btn',
            'run-algorithm-btn'
        ];
        
        algorithmButtons.forEach(id => {
            const btn = document.getElementById(id);
            if (btn) btn.disabled = !enabled;
        });
        
        // Also disable graph editing controls during animation
        const editButtons = [
            'add-node-btn', 'add-edge-btn', 
            'move-node-btn', 'undo-btn',
            'clear-btn', 'save-btn', 'load-btn'
        ];
        
        editButtons.forEach(id => {
            document.getElementById(id).disabled = !enabled;
        });
    }
    
    getCanvasCoordinates(event) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top
        };
    }
    
    setMode(mode) {
        if (this.animator.isAnimating) return;
        
        this.currentMode = mode;
        this.graph.setMode(mode);
        this.edgeStartNode = null;
        this.tempEdgeEnd = null;
        this.updateModeIndicator();
        this.updateStatusBar();
        this.animator.draw();
    }
    
    updateModeIndicator() {
        const modeText = {
            'add-node': 'Add Node Mode',
            'add-edge': 'Add Edge Mode',
            'move-node': 'Move Node Mode',
            null: 'None'
        }[this.currentMode];
        
        document.getElementById('mode-indicator').textContent = `Current Mode: ${modeText}`;
    }
    
    updateStatusBar(text) {
        const statusBar = document.getElementById('status-bar');
        if (text) {
            statusBar.textContent = text;
            return;
        }
        
        if (this.currentMode === 'add-node') {
            statusBar.textContent = 'Click anywhere on the canvas to add a node.';
        } else if (this.currentMode === 'add-edge') {
            if (this.edgeStartNode) {
                statusBar.textContent = 'Click on another node to create an edge. Click elsewhere to cancel.';
            } else {
                statusBar.textContent = 'Click on a node to start creating an edge.';
            }
        } else if (this.currentMode === 'move-node') {
            statusBar.textContent = 'Drag nodes to move them.';
        } else {
            statusBar.textContent = 'Ready. Select a mode to begin.';
        }
    }
    
    initEventListeners() {
        // Canvas event listeners
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', () => this.handleMouseUp());
        this.canvas.addEventListener('dblclick', (e) => this.handleDoubleClick(e));
        
        // Button event listeners
        document.getElementById('add-node-btn').addEventListener('click', () => this.setMode('add-node'));
        document.getElementById('add-edge-btn').addEventListener('click', () => this.setMode('add-edge'));
        document.getElementById('move-node-btn').addEventListener('click', () => this.setMode('move-node'));
        document.getElementById('undo-btn').addEventListener('click', () => this.undo());
        document.getElementById('clear-btn').addEventListener('click', () => this.clearGraph());
        document.getElementById('save-btn').addEventListener('click', () => this.saveGraph());
        document.getElementById('load-btn').addEventListener('click', () => this.loadGraph());
        
        // Close modal button
        document.querySelector('#load-graph-modal .close-modal').addEventListener('click', () => {
            document.getElementById('load-graph-modal').style.display = 'none';
        });
        
        // Algorithm buttons
        document.getElementById('dfs-btn').addEventListener('click', () => this.prepareAlgorithm('dfs'));
        document.getElementById('bfs-btn').addEventListener('click', () => this.prepareAlgorithm('bfs'));
        document.getElementById('dijkstra-btn').addEventListener('click', () => this.prepareAlgorithm('dijkstra'));
        document.getElementById('prim-btn').addEventListener('click', () => this.prepareAlgorithm('prim'));
        document.getElementById('kruskal-btn').addEventListener('click', () => this.prepareAlgorithm('kruskal'));
        document.getElementById('ucs-btn').addEventListener('click', () => this.prepareAlgorithm('ucs'));
        
        document.getElementById('run-algorithm-btn').addEventListener('click', () => this.runAlgorithm());
    }
    
    handleCanvasClick(event) {
        if (this.animator.isAnimating) return;
        
        const pos = this.getCanvasCoordinates(event);
        
        if (this.currentMode === 'add-node') {
            this.graph.addNode(pos.x, pos.y);
            this.animator.draw();
        } else if (this.currentMode === 'add-edge') {
            const clickedNode = this.graph.findNodeAtPosition(pos.x, pos.y);
            
            if (clickedNode) {
                if (!this.edgeStartNode) {
                    // First node selected
                    this.edgeStartNode = clickedNode;
                    this.graph.selectedNode = clickedNode.id;
                    this.updateStatusBar();
                    this.animator.draw();
                } else if (clickedNode.id !== this.edgeStartNode.id) {
                    // Second node selected - create edge
                    const weight = prompt('Enter edge weight:', '1');
                    if (weight !== null && !isNaN(weight)) {
                        // Only save state once when the edge is actually created
                        this.graph.addEdge(this.edgeStartNode.id, clickedNode.id, parseInt(weight));
                    }
                    this.edgeStartNode = null;
                    this.graph.selectedNode = null;
                    this.animator.draw();
                }
            } else if (this.edgeStartNode) {
                // Clicked outside a node - cancel edge creation
                this.edgeStartNode = null;
                this.graph.selectedNode = null;
                this.animator.draw();
            }
        }
    }
    
    handleMouseDown(event) {
        if (this.animator.isAnimating) return;
        
        const pos = this.getCanvasCoordinates(event);
        const clickedNode = this.graph.findNodeAtPosition(pos.x, pos.y);
        
        if (this.currentMode === 'move-node' && clickedNode) {
            this.isDragging = true;
            this.dragNode = clickedNode;
            this.graph.selectedNode = clickedNode.id;
            this.animator.draw();
        }
    }
    
    handleMouseMove(event) {
        if (this.animator.isAnimating) return;
        
        const pos = this.getCanvasCoordinates(event);
        
        if (this.isDragging && this.dragNode) {
            this.dragNode.x = pos.x;
            this.dragNode.y = pos.y;
            this.animator.draw();
        } else if (this.currentMode === 'add-edge' && this.edgeStartNode) {
            this.tempEdgeEnd = pos;
            this.animator.draw();
        }
    }
    
    handleMouseUp() {
        if (this.animator.isAnimating) return;
        
        if (this.isDragging) {
            this.isDragging = false;
            this.dragNode = null;
            this.graph.selectedNode = null;
            // Only save state once at the end of the drag operation
            this.graph.saveState();
            this.animator.draw();
        }
    }
    
    handleDoubleClick(event) {
        if (this.animator.isAnimating) return;
        
        const pos = this.getCanvasCoordinates(event);
        const clickedNode = this.graph.findNodeAtPosition(pos.x, pos.y);
        
        if (clickedNode) {
            const newLabel = prompt('Enter new node label:', clickedNode.label);
            if (newLabel !== null) {
                clickedNode.label = newLabel;
                this.animator.draw();
            }
            return;
        }
        
        // Check if double-clicked on an edge to edit weight
        for (const edge of this.graph.edges) {
            const fromNode = this.graph.getNodeById(edge.source);
            const toNode = this.graph.getNodeById(edge.target);
            
            if (!fromNode || !toNode) continue;
            
            if (this.isPointOnEdge(pos.x, pos.y, fromNode.x, fromNode.y, toNode.x, toNode.y)) {
                const newWeight = prompt('Enter new edge weight:', edge.weight.toString());
                if (newWeight !== null && !isNaN(newWeight)) {
                    this.graph.updateEdgeWeight(edge.source, edge.target, parseInt(newWeight));
                    this.animator.draw();
                }
                return;
            }
        }
    }
    
    isPointOnEdge(px, py, x1, y1, x2, y2, tolerance = 5) {
        // Check if point (px, py) is near the line segment from (x1, y1) to (x2, y2)
        const lineLength = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
        const distance = Math.abs((y2 - y1) * px - (x2 - x1) * py + x2 * y1 - y2 * x1) / lineLength;
        
        if (distance > tolerance) return false;
        
        // Check if the point is within the segment's bounding box
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);
        
        return px >= minX - tolerance && px <= maxX + tolerance && 
               py >= minY - tolerance && py <= maxY + tolerance;
    }
    
    undo() {
        if (this.animator.isAnimating) return;
        
        if (this.graph.undo()) {
            this.animator.draw();
            document.getElementById('status-bar').textContent = 'Undo successful.';
        } else {
            document.getElementById('status-bar').textContent = 'Nothing to undo.';
        }
    }
    
    clearGraph() {
        if (this.animator.isAnimating) return;
        
        if (confirm('Are you sure you want to clear the graph?')) {
            this.graph.clear();
            this.animator.clearHighlights();
            document.getElementById('status-bar').textContent = 'Graph cleared.';
        }
    }
    
    saveGraph() {
        // Get graph name from user
        const graphName = prompt('Enter a name for your graph:', 'Untitled Graph');
        if (!graphName) return; // User cancelled

        // Prepare graph data
        const graphData = {
            name: graphName,
            nodes: this.graph.nodes.map(node => ({
                id: node.id,
                x: node.x,
                y: node.y,
                label: node.label
            })),
            edges: this.graph.edges.map(edge => ({
                source: edge.source,
                target: edge.target,
                weight: edge.weight
            })),
            algorithm_results: this.animator.resultText !== '' && this.animator.resultText !== 'No algorithm executed yet.' && this.animator.resultText !== 'Animation reset.' ? [{
                algorithm: this.currentAlgorithm || 'unknown',
                result: this.animator.resultText,
                timestamp: new Date().toISOString()
            }] : []
        };

        // Save to database
        fetch('/api/mygraphs', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(graphData)
        })
        .then(response => {
            if (!response.ok) {
                // If response is not OK (e.g., 4xx or 5xx status)
                return response.json().then(errorData => {
                    console.error('Backend error response:', errorData);
                    throw new Error(errorData.error || 'Unknown backend error');
                });
            }
            return response.json();
        })
        .then(data => {
            if (data.error) {
                console.error('Error from backend:', data.error);
                throw new Error(data.error);
            }
            document.getElementById('status-bar').textContent = 'Graph saved successfully!';
            console.log('Graph saved, redirecting to /my-graphs');
            // Redirect to my-graphs page to show the newly saved graph
            window.location.href = '/my-graphs';

            // Record activity
            return fetch('/api/user/activities', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    type: 'graph_created',
                    description: `Created new graph: ${graphData.name}`,
                    graph_id: data.id,
                    graph_name: graphData.name
                })
            });
        })
        .catch(error => {
            console.error('Error saving graph:', error);
            document.getElementById('status-bar').textContent = `Error: ${error.message}`;
        });
    }
    
    loadGraph() {
        if (this.animator.isAnimating) return;
        
        // Show the load graph modal
        const modal = document.getElementById('load-graph-modal');
        const graphList = document.getElementById('graph-list');
        modal.style.display = 'block';
        
        // Fetch available graphs
        fetch('/api/mygraphs', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        })
        .then(response => response.json())
        .then(graphs => {
            if (graphs.error) {
                throw new Error(graphs.error);
            }
            
            // Clear existing list
            graphList.innerHTML = '';
            
            if (graphs.length === 0) {
                graphList.innerHTML = '<p style="text-align: center; padding: 20px;">No saved graphs found.</p>';
                return;
            }
            
            // Add each graph to the list
            graphs.forEach(graph => {
                const graphItem = document.createElement('div');
                graphItem.className = 'graph-item';
                graphItem.innerHTML = `
                    <div class="graph-item-info">
                        <h3>${graph.name}</h3>
                        <p>Created: ${new Date(graph.created_at).toLocaleDateString()}</p>
                    </div>
                    <button class="load-btn" onclick="ui.loadSelectedGraph('${graph.id}')">Load</button>
                `;
                graphList.appendChild(graphItem);
            });
        })
        .catch(error => {
            console.error('Error fetching graphs:', error);
            document.getElementById('status-bar').textContent = `Error: ${error.message}`;
        });
    }
    
    loadSelectedGraph(graphId) {
        // Load graph from database
        fetch(`/api/mygraphs/${graphId}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                throw new Error(data.error);
            }
            
            // Clear existing graph
            this.graph.clear();
            
            // Load nodes
            data.nodes.forEach(node => {
                this.graph.addNode(node.x, node.y, node.id, node.label);
            });
            
            // Load edges
            data.edges.forEach(edge => {
                this.graph.addEdge(edge.source, edge.target, edge.weight);
            });
            
            this.animator.clearHighlights();
            this.animator.draw();
            document.getElementById('status-bar').textContent = 'Graph loaded successfully.';
            
            // Close the modal
            document.getElementById('load-graph-modal').style.display = 'none';
        })
        .catch(error => {
            console.error('Error loading graph:', error);
            document.getElementById('status-bar').textContent = `Error: ${error.message}`;
        });
    }
    
    prepareAlgorithm(algorithm) {
        console.log(`Preparing ${algorithm} algorithm`);
        if (this.animator.isAnimating) {
            console.warn("Animation in progress - cannot start new algorithm");
            return;
        }

        this.currentAlgorithm = algorithm;
        const nodeSelection = document.getElementById('node-selection');
        
        // Hide node selection for Kruskal's
        if (algorithm === 'kruskal') {
            nodeSelection.style.display = 'none';
            console.log("Running Kruskal's algorithm immediately");
            this.runAlgorithm();
            return;
        }
        
        // Show node selection for other algorithms
        nodeSelection.style.display = 'block';
        document.getElementById('start-node-input').placeholder = 
            algorithm === 'ucs' ? 'Start Node ID' : 'Start Node ID';
        
        if (algorithm === 'ucs') {
            document.getElementById('end-node-container').style.display = 'block';
            document.getElementById('end-node-input').placeholder = 'End Node ID';
        } else {
            document.getElementById('end-node-container').style.display = 'none';
        }
    }

    runAlgorithm() {
        console.log(`Attempting to run ${this.currentAlgorithm}`);
        if (this.animator.isAnimating) {
            console.warn("Animation already in progress");
            return;
        }

        this.animator.stopAnimation();
        this.animator.clearHighlights();

        // Get graph ID from URL if we're editing an existing graph
        const urlParams = new URLSearchParams(window.location.search);
        const graphId = urlParams.get('id');

        console.log("Graph ID from URL:", graphId);

        // Special handling for Kruskal's
        if (this.currentAlgorithm === 'kruskal') {
            console.log("Executing Kruskal's algorithm");
            try {
                runKruskal(this.graph, this.animator);
                // Increment algorithms run count
                fetch('/api/user/algorithms-run', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                }).catch(error => console.error('Error incrementing algorithms run:', error));
            } catch (error) {
                console.error("Error running Kruskal's:", error);
                this.animator.setResultText("Error: " + error.message);
            }
            return;
        }

        // Handle other algorithms
        const startNodeInput = document.getElementById('start-node-input').value.trim();
        const endNodeInput = document.getElementById('end-node-input')?.value.trim();
        
        // Validate inputs
        let startNode, endNode;
        
        if (this.currentAlgorithm === 'ucs' || 
            this.currentAlgorithm === 'dfs' || 
            this.currentAlgorithm === 'bfs' || 
            this.currentAlgorithm === 'dijkstra' ||
            this.currentAlgorithm === 'prim') {
            
            startNode = this.graph.getNodeById(parseInt(startNodeInput));
            if (!startNode) {
                alert('Please enter a valid start node ID.');
                return;
            }
        }
        
        if (this.currentAlgorithm === 'ucs') {
            endNode = this.graph.getNodeById(parseInt(endNodeInput));
            if (!endNode) {
                alert('Please enter a valid end node ID.');
                return;
            }
        }
        
        // Run the selected algorithm
        this.animator.stopAnimation();
        this.animator.clearHighlights();
        
        try {
            switch (this.currentAlgorithm) {
                case 'dfs':
                    runDFS(this.graph, startNode.id, this.animator);
                    break;
                case 'bfs':
                    runBFS(this.graph, startNode.id, this.animator);
                    break;
                case 'dijkstra':
                    runDijkstra(this.graph, startNode.id, this.animator);
                    break;
                case 'prim':
                    runPrim(this.graph, startNode.id, this.animator);
                    break;
                case 'kruskal':
                    runKruskal(this.graph, this.animator);
                    break;
                case 'ucs':
                    runUCS(this.graph, startNode.id, endNode.id, this.animator);
                    break;
            }
            
            // Increment algorithms run count
            fetch('/api/user/algorithms-run', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            }).catch(error => console.error('Error incrementing algorithms run:', error));
        } catch (error) {
            console.error(`Error running ${this.currentAlgorithm}:`, error);
            this.animator.setResultText("Error: " + error.message);
        }
    }
}