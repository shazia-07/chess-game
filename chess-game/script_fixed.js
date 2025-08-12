class ChessGame {
    constructor() {
        this.board = this.initializeBoard();
        this.currentPlayer = 'white';
        this.selectedSquare = null;
        this.validMoves = [];
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.gameOver = false;
        
        this.pieceSymbols = {
            'k': '♔', 'q': '♕', 'r': '♖', 'b': '♗', 'n': '♘', 'p': '♙',
            'K': '♚', 'Q': '♛', 'R': '♜', 'B': '♝', 'N': '♞', 'P': '♟'
        };
        
        this.initializeDOM();
        this.renderBoard();
        this.updateGameInfo();
    }

    initializeBoard() {
        return [
            ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
            ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
            [null, null, null, null, null, null, null, null],
            [null, null, null, null, null, null, null, null],
            [null, null, null, null, null, null, null, null],
            [null, null, null, null, null, null, null, null],
            ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
            ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
        ];
    }

    initializeDOM() {
        this.boardElement = document.getElementById('chess-board');
        this.turnDisplay = document.getElementById('turn-display');
        this.gameStatus = document.getElementById('game-status');
        this.capturedWhiteElement = document.getElementById('white-captured');
        this.capturedBlackElement = document.getElementById('black-captured');
        
        const newGameBtn = document.getElementById('new-game-btn');
        const undoBtn = document.getElementById('undo-btn');
        const flipBtn = document.getElementById('flip-btn');
        
        if (newGameBtn) newGameBtn.addEventListener('click', () => this.newGame());
        if (undoBtn) undoBtn.addEventListener('click', () => this.undoMove());
        if (flipBtn) flipBtn.addEventListener('click', () => this.flipBoard());
    }

    renderBoard() {
        if (!this.boardElement) return;
        
        this.boardElement.innerHTML = '';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `square ${(row + col) % 2 === 0 ? 'white' : 'black'}`;
                square.dataset.row = row;
                square.dataset.col = col;
                
                const piece = this.board[row][col];
                if (piece) {
                    square.textContent = this.pieceSymbols[piece];
                }
                
                square.addEventListener('click', (e) => this.handleSquareClick(e));
                this.boardElement.appendChild(square);
            }
        }
        this.highlightValidMoves();
    }

    handleSquareClick(e) {
        if (this.gameOver) return;
        
        const row = parseInt(e.target.dataset.row);
        const col = parseInt(e.target.dataset.col);
        
        if (this.selectedSquare) {
            const move = this.validMoves.find(m => 
                m.to.row === row && m.to.col === col
            );
            
            if (move) {
                this.makeMove(move);
            } else {
                this.clearSelection();
            }
        } else {
            const piece = this.board[row][col];
            if (piece && this.isPieceColor(piece, this.currentPlayer)) {
                this.selectSquare(row, col);
            }
        }
    }

    selectSquare(row, col) {
        this.selectedSquare = { row, col };
        this.validMoves = this.getValidMovesForPiece(row, col);
        this.renderBoard();
    }

    clearSelection() {
        this.selectedSquare = null;
        this.validMoves = [];
        this.renderBoard();
    }

    getValidMovesForPiece(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];
        
        const color = piece === piece.toUpperCase() ? 'white' : 'black';
        if (color !== this.currentPlayer) return [];
        
        const pieceType = piece.toLowerCase();
        let moves = [];
        
        switch (pieceType) {
            case 'p':
                moves = this.getPawnMoves(row, col, color);
                break;
            case 'r':
                moves = this.getRookMoves(row, col, color);
                break;
            case 'n':
                moves = this.getKnightMoves(row, col, color);
                break;
            case 'b':
                moves = this.getBishopMoves(row, col, color);
                break;
            case 'q':
                moves = this.getQueenMoves(row, col, color);
                break;
            case 'k':
                moves = this.getKingMoves(row, col, color);
                break;
        }
        
        return moves.filter(move => this.isMoveLegal(move));
    }

    getPawnMoves(row, col, color) {
        const moves = [];
        const direction = color === 'white' ? -1 : 1;
        const startRow = color === 'white' ? 6 : 1;
        
        // Forward move
        if (this.isValidSquare(row + direction, col) && !this.board[row + direction][col]) {
            moves.push({ from: { row, col }, to: { row: row + direction, col } });
            
            // Double move from starting position
            if (row === startRow && !this.board[row + 2 * direction][col]) {
                moves.push({ from: { row, col }, to: { row: row + 2 * direction, col } });
            }
        }
        
        // Captures
        [-1, 1].forEach(dc => {
            const newRow = row + direction;
            const newCol = col + dc;
            if (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (targetPiece && !this.isPieceColor(targetPiece, color)) {
                    moves.push({ from: { row, col }, to: { row: newRow, col: newCol } });
                }
            }
        });
        
        return moves;
    }

    getRookMoves(row, col, color) {
        return this.getStraightMoves(row, col, color, [[0, 1], [1, 0], [0, -1], [-1, 0]]);
    }

    getBishopMoves(row, col, color) {
        return this.getStraightMoves(row, col, color, [[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    }

    getKnightMoves(row, col, color) {
        const moves = [];
        const knightMoves = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
        
        knightMoves.forEach(([dr, dc]) => {
            const newRow = row + dr;
            const newCol = col + dc;
            if (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece || !this.isPieceColor(targetPiece, color)) {
                    moves.push({ from: { row, col }, to: { row: newRow, col: newCol } });
                }
            }
        });
        
        return moves;
    }

    getQueenMoves(row, col, color) {
        return this.getStraightMoves(row, col, color, [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
    }

    getKingMoves(row, col, color) {
        const moves = [];
        const kingMoves = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
        
        kingMoves.forEach(([dr, dc]) => {
            const newRow = row + dr;
            const newCol = col + dc;
            if (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece || !this.isPieceColor(targetPiece, color)) {
                    moves.push({ from: { row, col }, to: { row: newRow, col: newCol } });
                }
            }
        });
        
        return moves;
    }

    getStraightMoves(row, col, color, directions) {
        const moves = [];
        
        directions.forEach(([dr, dc]) => {
            let newRow = row + dr;
            let newCol = col + dc;
            
            while (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                
                if (!targetPiece) {
                    moves.push({ from: { row, col }, to: { row: newRow, col: newCol } });
                } else {
                    if (!this.isPieceColor(targetPiece, color)) {
                        moves.push({ from: { row, col }, to: { row: newRow, col: newCol } });
                    }
                    break;
                }
                
                newRow += dr;
                newCol += dc;
            }
        });
        
        return moves;
    }

    isMoveLegal(move) {
        const tempBoard = this.board.map(row => [...row]);
        
        // Make the move on temporary board
        const piece = tempBoard[move.from.row][move.from.col];
        tempBoard[move.to.row][move.to.col] = piece;
        tempBoard[move.from.row][move.from.col] = null;
        
        // Check if king is in check after move
        const color = this.isPieceColor(piece, 'white') ? 'white' : 'black';
        const kingPos = this.findKingPosition(color, tempBoard);
        
        return !this.isSquareAttacked(kingPos.row, kingPos.col, color === 'white' ? 'black' : 'white', tempBoard);
    }

    findKingPosition(color, board) {
        const kingSymbol = color === 'white' ? 'k' : 'K';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (board[r][c] === kingSymbol) {
                    return { row: r, col: c };
                }
            }
        }
        return null;
    }

    isSquareAttacked(row, col, byColor, board = this.board) {
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = board[r][c];
                if (piece && this.isPieceColor(piece, byColor)) {
                    const moves = this.getValidMovesForPiece(r, c);
                    if (moves.some(move => move.to.row === row && move.to.col === col)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    isPieceColor(piece, color) {
        return (piece === piece.toUpperCase()) === (color === 'white');
    }

    isValidSquare(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    makeMove(move) {
        const piece = this.board[move.from.row][move.from.col];
        const capturedPiece = this.board[move.to.row][move.to.col];
        
        if (capturedPiece) {
            const capturedColor = this.isPieceColor(capturedPiece, 'white') ? 'white' : 'black';
            this.capturedPieces[capturedColor].push(capturedPiece);
        }
        
        this.board[move.to.row][move.to.col] = piece;
        this.board[move.from.row][move.from.col] = null;
        
        this.moveHistory.push(move);
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        
        this.clearSelection();
        this.renderBoard();
        this.updateGameInfo();
    }

    undoMove() {
        if (this.moveHistory.length === 0) return;
        
        const lastMove = this.moveHistory.pop();
        const piece = this.board[lastMove.to.row][lastMove.to.col];
        
        this.board[lastMove.from.row][lastMove.from.col] = piece;
        this.board[lastMove.to.row][lastMove.to.col] = null;
        
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        this.clearSelection();
        this.renderBoard();
        this.updateGameInfo();
    }

    newGame() {
        this.board = this.initializeBoard();
        this.currentPlayer = 'white';
        this.selectedSquare = null;
        this.validMoves = [];
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.gameOver = false;
        this.renderBoard();
        this.updateGameInfo();
    }

    flipBoard() {
        // Optional: Implement board flipping logic if needed
        this.renderBoard();
    }

    updateGameInfo() {
        if (this.turnDisplay) {
            this.turnDisplay.textContent = `${this.currentPlayer.charAt(0).toUpperCase() + this.currentPlayer.slice(1)} to move`;
        }
        
        if (this.capturedWhiteElement) {
            this.capturedWhiteElement.textContent = this.capturedPieces.white.map(p => this.pieceSymbols[p]).join(' ') || 'None';
        }
        
        if (this.capturedBlackElement) {
            this.capturedBlackElement.textContent = this.capturedPieces.black.map(p => this.pieceSymbols[p]).join(' ') || 'None';
        }
    }

    highlightValidMoves() {
        const squares = document.querySelectorAll('.square');
        squares.forEach(square => {
            square.classList.remove('selected', 'valid-move');
        });
        
        if (this.selectedSquare) {
            const selectedSquare = document.querySelector(`[data-row="${this.selectedSquare.row}"][data-col="${this.selectedSquare.col}"]`);
            if (selectedSquare) selectedSquare.classList.add('selected');
        }
        
        this.validMoves.forEach(move => {
            const validSquare = document.querySelector(`[data-row="${move.to.row}"][data-col="${move.to.col}"]`);
            if (validSquare) validSquare.classList.add('valid-move');
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.game = new ChessGame();
});
