class Graph {
    constructor() {
        this.nodes = [];
        this.edges = [];
        this.nodeIdCounter = 1;
        this.history = [];
        this.selectedNode = null;
        this.mode = null; // 'add-node', 'add-edge', 'move-node'
    }

    addNode(x, y, id = null, label = null) {
        const nodeId = id !== null ? id : this.nodeIdCounter++;
        const nodeLabel = label !== null ? label : nodeId.toString();
        // Ensure ID is always a string for consistent comparison later
        const node = { id: String(nodeId), x, y, label: nodeLabel };
        this.nodes.push(node);
        this.saveState();
        return node;
    }

    removeNode(nodeId) {
        const targetNodeId = String(nodeId);
        this.nodes = this.nodes.filter(node => node.id !== targetNodeId);
        this.edges = this.edges.filter(edge => 
            String(edge.source) !== targetNodeId && String(edge.target) !== targetNodeId
        );
        this.saveState();
    }

    addEdge(source, target, weight = 1) {
        const s = String(source);
        const t = String(target);
        // Check if edge already exists
        const existingEdge = this.edges.find(edge => 
            (String(edge.source) === s && String(edge.target) === t) || 
            (String(edge.source) === t && String(edge.target) === s)
        );
        
        if (existingEdge) {
            return existingEdge;
        }

        const edge = { source: s, target: t, weight };
        this.edges.push(edge);
        this.saveState();
        return edge;
    }

    removeEdge(source, target) {
        const s = String(source);
        const t = String(target);
        this.edges = this.edges.filter(edge => 
            !(String(edge.source) === s && String(edge.target) === t) && 
            !(String(edge.source) === t && String(edge.target) === s)
        );
        this.saveState();
    }

    updateEdgeWeight(source, target, weight) {
        const s = String(source);
        const t = String(target);
        const edge = this.edges.find(e => 
            (String(e.source) === s && String(e.target) === t) || 
            (String(e.source) === t && String(e.target) === s)
        );
        
        if (edge) {
            edge.weight = weight;
            this.saveState();
            return true;
        }
        return false;
    }

    getNodeById(id) {
        const targetId = String(id);
        return this.nodes.find(node => node.id === targetId);
    }

    getEdgeBetween(source, target) {
        const s = String(source);
        const t = String(target);
        return this.edges.find(edge => 
            (String(edge.source) === s && String(edge.target) === t) || 
            (String(edge.source) === t && String(edge.target) === s)
        );
    }

    getNeighbors(nodeId) {
        const targetNodeId = String(nodeId);
        const neighbors = [];
        for (const edge of this.edges) {
            if (String(edge.source) === targetNodeId) neighbors.push({ node: edge.target, weight: edge.weight });
            if (String(edge.target) === targetNodeId) neighbors.push({ node: edge.source, weight: edge.weight });
        }
        return neighbors;
    }

    getAllEdges() {
        return [...this.edges];
    }

    getAllNodes() {
        return [...this.nodes];
    }

    saveState() {
        // Create a deep copy of the current state
        const currentState = {
            nodes: JSON.parse(JSON.stringify(this.nodes)),
            edges: JSON.parse(JSON.stringify(this.edges)),
            nodeIdCounter: this.nodeIdCounter
        };

        // Only save if this is a new state
        if (this.history.length === 0 || 
            JSON.stringify(this.history[this.history.length - 1]) !== JSON.stringify(currentState)) {
            this.history.push(currentState);
            
            // Limit history size
            if (this.history.length > 50) {
                this.history.shift();
            }
        }
    }

    undo() {
        // Need at least 2 states to undo (current state + previous state)
        if (this.history.length > 1) {
            // Remove current state
            this.history.pop();
            // Get the previous state
            const prevState = this.history[this.history.length - 1];
            // Restore the previous state
            this.nodes = JSON.parse(JSON.stringify(prevState.nodes));
            this.edges = JSON.parse(JSON.stringify(prevState.edges));
            this.nodeIdCounter = prevState.nodeIdCounter;
            return true;
        }
        return false;
    }

    clear() {
        this.nodes = [];
        this.edges = [];
        this.nodeIdCounter = 1;
        this.history = [];
        this.saveState();
    }

    saveToLocalStorage() {
        const graphData = {
            nodes: this.nodes,
            edges: this.edges,
            nodeIdCounter: this.nodeIdCounter
        };
        localStorage.setItem('traversehelp-graph', JSON.stringify(graphData));
    }

    loadFromLocalStorage() {
        const savedData = localStorage.getItem('traversehelp-graph');
        if (savedData) {
            const graphData = JSON.parse(savedData);
            this.nodes = graphData.nodes.map(node => ({ ...node, id: String(node.id) })); // Ensure IDs are strings
            this.edges = graphData.edges.map(edge => ({ ...edge, source: String(edge.source), target: String(edge.target) })); // Ensure IDs are strings
            this.nodeIdCounter = graphData.nodeIdCounter;
            this.history = [];
            this.saveState();
            return true;
        }
        return false;
    }

    setMode(mode) {
        this.mode = mode;
        this.selectedNode = null;
    }

    findNodeAtPosition(x, y, radius = 20) {
        for (let i = this.nodes.length - 1; i >= 0; i--) {
            const node = this.nodes[i];
            const distance = Math.sqrt(Math.pow(node.x - x, 2) + Math.pow(node.y - y, 2));
            if (distance <= radius) {
                return node;
            }
        }
        return null;
    }
}