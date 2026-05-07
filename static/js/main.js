document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('graph-canvas');
    const graph = new Graph();
    const animator = new GraphAnimator(canvas, graph);
    const ui = new GraphUI(graph, animator);
    
    // Initial draw
    animator.draw();
    
    // Add event listeners for UI controls
    document.getElementById('add-node-btn').addEventListener('click', () => ui.setMode('add-node'));
    document.getElementById('add-edge-btn').addEventListener('click', () => ui.setMode('add-edge'));
    document.getElementById('move-node-btn').addEventListener('click', () => ui.setMode('move-node'));
    document.getElementById('undo-btn').addEventListener('click', () => ui.undo());
    document.getElementById('clear-btn').addEventListener('click', () => ui.clear());
    document.getElementById('load-btn').addEventListener('click', () => ui.loadGraph());
    
    // Algorithm buttons
    document.getElementById('dfs-btn').addEventListener('click', () => ui.prepareAlgorithm('dfs'));
    document.getElementById('bfs-btn').addEventListener('click', () => ui.prepareAlgorithm('bfs'));
    document.getElementById('dijkstra-btn').addEventListener('click', () => ui.prepareAlgorithm('dijkstra'));
    document.getElementById('prim-btn').addEventListener('click', () => ui.prepareAlgorithm('prim'));
    document.getElementById('kruskal-btn').addEventListener('click', () => ui.prepareAlgorithm('kruskal'));
    document.getElementById('ucs-btn').addEventListener('click', () => ui.prepareAlgorithm('ucs'));
    
    // Animation controls
    document.getElementById('play-pause-btn').addEventListener('click', () => ui.togglePlayPause());
    document.getElementById('step-btn').addEventListener('click', () => ui.step());
    document.getElementById('reset-btn').addEventListener('click', () => ui.reset());
    
    // Speed control
    const speedSlider = document.getElementById('speed-slider');
    const speedValue = document.getElementById('speed-value');
    speedSlider.addEventListener('input', (e) => {
        const speed = parseFloat(e.target.value);
        animator.setSpeed(speed);
        speedValue.textContent = `${speed}x`;
    });
    
    // Expose instances for debugging
    window.graph = graph;
    window.animator = animator;
    window.ui = ui;
});