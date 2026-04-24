class Game2048 {
    constructor() {
        this.board = Array(4).fill().map(() => Array(4).fill(0));
        this.score = 0;
        this.bestScore = this.loadBestScore();
        this.gameOver = false;
        this.gameWon = false;
        this.history = [];
        this.maxHistory = 3;
        this.gameBoard = document.getElementById('game-board');
        this.scoreElement = document.getElementById('score');
        this.bestScoreElement = document.getElementById('best-score');
        this.undoBtn = document.getElementById('undo-btn');
        this.newGameBtn = document.getElementById('new-game-btn');
        this.gameMessage = document.getElementById('game-message');
        this.messageTitle = document.getElementById('message-title');
        this.messageText = document.getElementById('message-text');
        this.finalScore = document.getElementById('final-score');
        this.tryAgainBtn = document.getElementById('try-again-btn');
        
        this.audioContext = null;
        this.initAudio();
        
        this.init();
        this.bindEvents();
    }
    
    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API 不支持');
        }
    }
    
    playSound(type) {
        if (!this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        switch (type) {
            case 'move':
                oscillator.frequency.value = 200;
                oscillator.type = 'sine';
                gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.1);
                break;
            case 'merge':
                oscillator.frequency.value = 400;
                oscillator.type = 'sine';
                gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.2);
                break;
            case 'gameOver':
                oscillator.frequency.value = 100;
                oscillator.type = 'sawtooth';
                gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.5);
                break;
            case 'win':
                oscillator.frequency.value = 523.25;
                oscillator.type = 'sine';
                gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
                setTimeout(() => {
                    const osc2 = this.audioContext.createOscillator();
                    const gain2 = this.audioContext.createGain();
                    osc2.connect(gain2);
                    gain2.connect(this.audioContext.destination);
                    osc2.frequency.value = 659.25;
                    osc2.type = 'sine';
                    gain2.gain.setValueAtTime(0.2, this.audioContext.currentTime);
                    gain2.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);
                    osc2.start(this.audioContext.currentTime);
                    osc2.stop(this.audioContext.currentTime + 0.3);
                }, 200);
                setTimeout(() => {
                    const osc3 = this.audioContext.createOscillator();
                    const gain3 = this.audioContext.createGain();
                    osc3.connect(gain3);
                    gain3.connect(this.audioContext.destination);
                    osc3.frequency.value = 783.99;
                    osc3.type = 'sine';
                    gain3.gain.setValueAtTime(0.2, this.audioContext.currentTime);
                    gain3.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.4);
                    osc3.start(this.audioContext.currentTime);
                    osc3.stop(this.audioContext.currentTime + 0.4);
                }, 400);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.2);
                break;
        }
    }
    
    init() {
        this.createBoard();
        this.resetGame();
    }
    
    createBoard() {
        this.gameBoard.innerHTML = '';
        
        const grid = document.createElement('div');
        grid.className = 'grid';
        
        for (let i = 0; i < 16; i++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            grid.appendChild(cell);
        }
        
        const tileContainer = document.createElement('div');
        tileContainer.className = 'tile-container';
        tileContainer.id = 'tile-container';
        
        this.gameBoard.appendChild(grid);
        this.gameBoard.appendChild(tileContainer);
    }
    
    resetGame() {
        this.board = Array(4).fill().map(() => Array(4).fill(0));
        this.score = 0;
        this.gameOver = false;
        this.gameWon = false;
        this.history = [];
        
        this.updateScore();
        this.updateUndoButton();
        this.hideGameMessage();
        
        this.addRandomTile();
        this.addRandomTile();
        this.renderBoard();
    }
    
    addRandomTile() {
        const emptyCells = [];
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                if (this.board[i][j] === 0) {
                    emptyCells.push({ row: i, col: j });
                }
            }
        }
        
        if (emptyCells.length > 0) {
            const { row, col } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
            this.board[row][col] = Math.random() < 0.9 ? 2 : 4;
            return { row, col, value: this.board[row][col] };
        }
        return null;
    }
    
    renderBoard() {
        const tileContainer = document.getElementById('tile-container');
        if (!tileContainer) return;
        
        tileContainer.innerHTML = '';
        
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                if (this.board[i][j] !== 0) {
                    this.createTile(i, j, this.board[i][j]);
                }
            }
        }
    }
    
    createTile(row, col, value, isNew = false, isMerged = false) {
        const tileContainer = document.getElementById('tile-container');
        if (!tileContainer) return;
        
        const tile = document.createElement('div');
        tile.className = `tile tile-${value}`;
        if (isNew) tile.classList.add('tile-new');
        if (isMerged) tile.classList.add('tile-merged');
        
        const size = (tileContainer.clientWidth - 30) / 4;
        const position = (size + 10);
        
        tile.style.width = `${size}px`;
        tile.style.height = `${size}px`;
        tile.style.left = `${col * position}px`;
        tile.style.top = `${row * position}px`;
        tile.style.fontSize = `${Math.min(size / 2, 40)}px`;
        tile.textContent = value;
        
        tileContainer.appendChild(tile);
        return tile;
    }
    
    saveState() {
        const state = {
            board: this.board.map(row => [...row]),
            score: this.score
        };
        
        this.history.push(state);
        
        if (this.history.length > this.maxHistory) {
            this.history.shift();
        }
        
        this.updateUndoButton();
    }
    
    undo() {
        if (this.history.length === 0) return;
        
        const previousState = this.history.pop();
        this.board = previousState.board;
        this.score = previousState.score;
        
        this.updateScore();
        this.updateUndoButton();
        this.renderBoard();
        this.playSound('move');
    }
    
    updateUndoButton() {
        this.undoBtn.disabled = this.history.length === 0;
    }
    
    updateScore() {
        this.scoreElement.textContent = this.score;
        
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            this.saveBestScore();
        }
        
        this.bestScoreElement.textContent = this.bestScore;
    }
    
    loadBestScore() {
        const saved = localStorage.getItem('bestScore2048');
        return saved ? parseInt(saved, 10) : 0;
    }
    
    saveBestScore() {
        localStorage.setItem('bestScore2048', this.bestScore.toString());
    }
    
    move(direction) {
        if (this.gameOver && !this.gameWon) return;
        
        this.saveState();
        
        let moved = false;
        let merged = false;
        
        switch (direction) {
            case 'up':
                moved = this.moveUp();
                break;
            case 'down':
                moved = this.moveDown();
                break;
            case 'left':
                moved = this.moveLeft();
                break;
            case 'right':
                moved = this.moveRight();
                break;
        }
        
        if (moved) {
            this.playSound('move');
            
            const newTile = this.addRandomTile();
            this.renderBoard();
            
            if (newTile) {
                setTimeout(() => {
                    this.createTile(newTile.row, newTile.col, newTile.value, true);
                }, 50);
            }
            
            if (this.checkWin()) {
                this.gameWon = true;
                this.showGameMessage('win');
                this.playSound('win');
            } else if (this.checkGameOver()) {
                this.gameOver = true;
                this.showGameMessage('lose');
                this.playSound('gameOver');
            }
        } else {
            this.history.pop();
        }
    }
    
    moveLeft() {
        let moved = false;
        for (let i = 0; i < 4; i++) {
            const row = this.board[i];
            const original = [...row];
            this.board[i] = this.processRow(row);
            if (JSON.stringify(original) !== JSON.stringify(this.board[i])) {
                moved = true;
            }
        }
        return moved;
    }
    
    moveRight() {
        let moved = false;
        for (let i = 0; i < 4; i++) {
            const row = this.board[i];
            const original = [...row];
            this.board[i] = this.processRow(row.reverse()).reverse();
            if (JSON.stringify(original) !== JSON.stringify(this.board[i])) {
                moved = true;
            }
        }
        return moved;
    }
    
    moveUp() {
        let moved = false;
        for (let j = 0; j < 4; j++) {
            const col = [this.board[0][j], this.board[1][j], this.board[2][j], this.board[3][j]];
            const original = [...col];
            const processed = this.processRow(col);
            
            for (let i = 0; i < 4; i++) {
                this.board[i][j] = processed[i];
            }
            
            if (JSON.stringify(original) !== JSON.stringify(processed)) {
                moved = true;
            }
        }
        return moved;
    }
    
    moveDown() {
        let moved = false;
        for (let j = 0; j < 4; j++) {
            const col = [this.board[0][j], this.board[1][j], this.board[2][j], this.board[3][j]];
            const original = [...col];
            const processed = this.processRow(col.reverse()).reverse();
            
            for (let i = 0; i < 4; i++) {
                this.board[i][j] = processed[i];
            }
            
            if (JSON.stringify(original) !== JSON.stringify(processed)) {
                moved = true;
            }
        }
        return moved;
    }
    
    processRow(row) {
        let filtered = row.filter(val => val !== 0);
        
        for (let i = 0; i < filtered.length - 1; i++) {
            if (filtered[i] === filtered[i + 1]) {
                filtered[i] *= 2;
                this.score += filtered[i];
                this.updateScore();
                this.playSound('merge');
                filtered[i + 1] = 0;
            }
        }
        
        filtered = filtered.filter(val => val !== 0);
        
        while (filtered.length < 4) {
            filtered.push(0);
        }
        
        return filtered;
    }
    
    checkWin() {
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                if (this.board[i][j] === 2048) {
                    return true;
                }
            }
        }
        return false;
    }
    
    checkGameOver() {
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                if (this.board[i][j] === 0) {
                    return false;
                }
            }
        }
        
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                if (j < 3 && this.board[i][j] === this.board[i][j + 1]) {
                    return false;
                }
                if (i < 3 && this.board[i][j] === this.board[i + 1][j]) {
                    return false;
                }
            }
        }
        
        return true;
    }
    
    showGameMessage(type) {
        this.gameMessage.classList.add('show');
        
        if (type === 'win') {
            this.messageTitle.textContent = '你赢了！';
            this.messageText.innerHTML = `恭喜你达到了 2048！<br>你的分数是：<span id="final-score">${this.score}</span>`;
            this.gameMessage.classList.add('game-won');
            this.gameMessage.classList.remove('game-lost');
        } else {
            this.messageTitle.textContent = '游戏结束';
            this.messageText.innerHTML = `你的最终分数是：<span id="final-score">${this.score}</span>`;
            this.gameMessage.classList.add('game-lost');
            this.gameMessage.classList.remove('game-won');
        }
    }
    
    hideGameMessage() {
        this.gameMessage.classList.remove('show');
        this.gameMessage.classList.remove('game-won', 'game-lost');
    }
    
    bindEvents() {
        document.addEventListener('keydown', (e) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
                const directions = {
                    'ArrowUp': 'up',
                    'ArrowDown': 'down',
                    'ArrowLeft': 'left',
                    'ArrowRight': 'right'
                };
                this.move(directions[e.key]);
            }
        });
        
        this.newGameBtn.addEventListener('click', () => {
            this.resetGame();
        });
        
        this.undoBtn.addEventListener('click', () => {
            this.undo();
        });
        
        this.tryAgainBtn.addEventListener('click', () => {
            this.resetGame();
        });
        
        let touchStartX = 0;
        let touchStartY = 0;
        
        this.gameBoard.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        });
        
        this.gameBoard.addEventListener('touchend', (e) => {
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            
            const diffX = touchEndX - touchStartX;
            const diffY = touchEndY - touchStartY;
            
            const minSwipeDistance = 30;
            
            if (Math.abs(diffX) > Math.abs(diffY)) {
                if (Math.abs(diffX) > minSwipeDistance) {
                    this.move(diffX > 0 ? 'right' : 'left');
                }
            } else {
                if (Math.abs(diffY) > minSwipeDistance) {
                    this.move(diffY > 0 ? 'down' : 'up');
                }
            }
        });
        
        window.addEventListener('resize', () => {
            this.renderBoard();
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new Game2048();
});
