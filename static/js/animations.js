class GraphAnimator {
    constructor(canvas, graph) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.graph = graph;
        this.animationQueue = [];
        this.isAnimating = false;
        this.currentAnimation = null;
        this.nodeRadius = 20;
        this.highlightedNodes = new Set();
        this.highlightedEdges = new Set();
        this.pathEdges = new Set();
        this.resultText = '';
        
        // Colors
        this.colors = {
            background: '#ffffff',
            node: '#4285f4',
            nodeText: '#ffffff',
            edge: '#666666',
            edgeText: '#333333',
            highlightedNode: '#f4b400',
            highlightedEdge: '#f4b400',
            pathNode: '#0f9d58',
            pathEdge: '#0f9d58',
            selectedNode: '#db4437'
        };
        
        // Animation state
        this.animationState = {
            progress: 0,
            duration: 500,
            startTime: 0
        };
        
        // Animation controls
        this.animationSpeed = 1;
        this.isPaused = false;
        this.currentStepIndex = 0;
        this.animationTimeout = null;
        this.onAnimationStateChange = null;
        
        this.initAnimationControls();
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }
    
    initAnimationControls() {
        document.getElementById('play-pause-btn').addEventListener('click', () => this.togglePlayPause());
        document.getElementById('step-btn').addEventListener('click', () => this.stepForward());
        document.getElementById('reset-btn').addEventListener('click', () => this.resetAnimation());
        document.getElementById('speed-slider').addEventListener('input', (e) => {
            this.animationSpeed = parseFloat(e.target.value);
            document.getElementById('speed-value').textContent = `${this.animationSpeed}x`;
        });
    }
    
    togglePlayPause() {
        this.isPaused = !this.isPaused;
        const btn = document.getElementById('play-pause-btn');
        btn.textContent = this.isPaused ? '▶️ Play' : '⏸️ Pause';
        
        if (!this.isPaused && this.isAnimating) {
            this.processNextAnimationStep();
        }
    }
    
    stepForward() {
        if (this.isAnimating && this.isPaused) {
            this.processSingleStep();
        }
    }
    
    resetAnimation() {
        this.stopAnimation();
        this.clearHighlights();
        this.setResultText('Animation reset.');
        document.getElementById('play-pause-btn').disabled = true;
        document.getElementById('step-btn').disabled = true;
        document.getElementById('reset-btn').disabled = true;
    }
    
    updateProgressBar() {
        const progress = (this.currentStepIndex / this.animationQueue.length) * 100;
        document.getElementById('progress-fill').style.width = `${progress}%`;
    }
    
    resizeCanvas() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        this.draw();
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw edges
        for (const edge of this.graph.edges) {
            const fromNode = this.graph.getNodeById(edge.source);
            const toNode = this.graph.getNodeById(edge.target);
            
            if (!fromNode || !toNode) {
                console.warn('Skipping edge due to missing node:', edge, 'fromNode:', fromNode, 'toNode:', toNode);
                continue;
            }
            
            const isHighlighted = this.highlightedEdges.has(edge);
            const isPathEdge = this.pathEdges.has(edge);
            
            this.drawEdge(
                fromNode.x, fromNode.y, 
                toNode.x, toNode.y, 
                edge.weight,
                isHighlighted ? this.colors.highlightedEdge : 
                    isPathEdge ? this.colors.pathEdge : this.colors.edge
            );
        }
        
        // Draw nodes
        for (const node of this.graph.nodes) {
            const isHighlighted = this.highlightedNodes.has(node.id);
            const isSelected = this.graph.selectedNode === node.id;
            
            this.drawNode(
                node.x, node.y, 
                node.label,
                isSelected ? this.colors.selectedNode : 
                    isHighlighted ? this.colors.highlightedNode : 
                    this.highlightedNodes.has(node.id) ? this.colors.highlightedNode : 
                    this.colors.node
            );
        }
    }
    
    drawNode(x, y, label, color) {
        // Draw node circle
        this.ctx.beginPath();
        this.ctx.arc(x, y, this.nodeRadius, 0, Math.PI * 2);
        this.ctx.fillStyle = color;
        this.ctx.fill();
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        // Draw node label
        this.ctx.fillStyle = this.colors.nodeText;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.font = '14px Roboto';
        this.ctx.fillText(label, x, y);
    }
    
    drawEdge(x1, y1, x2, y2, weight, color) {
        // Draw line
        this.ctx.beginPath();
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 3;
        this.ctx.stroke();
        
        // Draw weight
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        
        this.ctx.fillStyle = this.colors.background;
        this.ctx.beginPath();
        this.ctx.arc(midX, midY, 12, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
        
        this.ctx.fillStyle = this.colors.edgeText;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.font = '10px Roboto';
        this.ctx.fillText(weight.toString(), midX, midY);
    }
    
    highlightNode(nodeId, highlight = true) {
        if (highlight) {
            this.highlightedNodes.add(nodeId);
        } else {
            this.highlightedNodes.delete(nodeId);
        }
        this.draw();
    }
    
    highlightEdge(edge, highlight = true) {
        if (highlight) {
            this.highlightedEdges.add(edge);
        } else {
            this.highlightedEdges.delete(edge);
        }
        this.draw();
    }
    
    markPathEdge(edge, isPath = true) {
        if (isPath) {
            this.pathEdges.add(edge);
        } else {
            this.pathEdges.delete(edge);
        }
        this.draw();
    }
    
    markPathNode(nodeId, isPath = true) {
        if (isPath) {
            this.highlightedNodes.add(nodeId);
        } else {
            this.highlightedNodes.delete(nodeId);
        }
        this.draw();
    }
    
    clearHighlights() {
        this.highlightedNodes.clear();
        this.highlightedEdges.clear();
        this.pathEdges.clear();
        this.draw();
    }
    
    setResultText(text) {
        this.resultText = text;
        document.getElementById('result-panel').textContent = text;
    }
    
    animateAlgorithm(steps) {
        this.animationQueue = steps;
        this.currentStepIndex = 0;
        this.isPaused = false;
        this.isAnimating = true;
        
        // Enable controls
        document.getElementById('play-pause-btn').disabled = false;
        document.getElementById('step-btn').disabled = false;
        document.getElementById('reset-btn').disabled = false;
        document.getElementById('play-pause-btn').textContent = '⏸️ Pause';
        
        if (this.onAnimationStateChange) {
            this.onAnimationStateChange(true);
        }
        
        this.processNextAnimationStep();
    }
    
    processNextAnimationStep() {
        if (this.isPaused) return;
        this.processSingleStep();
    }
    
    processSingleStep() {
        if (this.currentStepIndex >= this.animationQueue.length) {
            this.stopAnimation();
            return;
        }
        
        const step = this.animationQueue[this.currentStepIndex];
        this.currentStepIndex++;
        this.updateProgressBar();
        
        // Process the animation step
        switch (step.type) {
            case 'highlight':
                if (step.nodeId) {
                    this.highlightNode(step.nodeId, step.highlight);
                }
                if (step.edge) {
                    this.highlightEdge(step.edge, step.highlight);
                }
                this.queueNextStep(step.duration || 500);
                break;
                
            case 'path':
                if (step.nodeId) {
                    this.markPathNode(step.nodeId, step.isPath);
                }
                if (step.edge) {
                    this.markPathEdge(step.edge, step.isPath);
                }
                this.queueNextStep(step.duration || 500);
                break;
                
            case 'result':
                this.setResultText(step.text);
                this.queueNextStep(step.duration || 1000);
                break;
                
            case 'delay':
                this.queueNextStep(step.duration || 500);
                break;
                
            default:
                this.queueNextStep(0);
                break;
        }
    }
    
    queueNextStep(baseDuration) {
        if (this.animationTimeout) {
            clearTimeout(this.animationTimeout);
        }
        
        const duration = baseDuration / this.animationSpeed;
        this.animationTimeout = setTimeout(() => {
            if (!this.isPaused) {
                this.processNextAnimationStep();
            }
        }, duration);
    }
    
    stopAnimation() {
        if (this.animationTimeout) {
            clearTimeout(this.animationTimeout);
            this.animationTimeout = null;
        }
        this.isAnimating = false;
        this.animationQueue = [];
        this.currentStepIndex = 0;
        
        if (this.onAnimationStateChange) {
            this.onAnimationStateChange(false);
        }
    }
}