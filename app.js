const app = {
    game: null,
    modal: null,

    init() {
        this.modal = new bootstrap.Modal(document.getElementById('handModal'));
        const saved = localStorage.getItem('spadesGame');
        if (saved) {
            this.game = JSON.parse(saved);
            this.render();
            document.getElementById('setupView').classList.add('d-none');
            document.getElementById('gameView').classList.remove('d-none');
        }
    },

    startGame() {
        this.game = {
            settings: {
                winningScore: parseInt(document.getElementById('winningScoreInput').value) || 500,
                // bagRule: document.querySelector('input[name="bagRule"]:checked').value,
                ruleBags: document.getElementById('ruleBags').checked,
                rule10for200: document.getElementById('rule10for200').checked,
                rule3Set: document.getElementById('rule3Set').checked,
                ruleBlind: document.getElementById('ruleBlind').checked,
                // ruleNil: document.getElementById('ruleNil').checked
            },
            teams: [
                { name: document.getElementById('t1NameInput').value || "Team 1", score: 0, bags: 0, sets: 0 },
                { name: document.getElementById('t2NameInput').value || "Team 2", score: 0, bags: 0, sets: 0 }
            ],
            history: []
        };
        this.saveAndRefresh();
        document.getElementById('setupView').classList.add('d-none');
        document.getElementById('gameView').classList.remove('d-none');
    },

    // CORE SCORING ENGINE
    calculateTeamHand(bid, books, isBlind, settings) {
        let res = { points: 0, bags: 0, set: false };
        const mult = isBlind ? 2 : 1;

        // // Nil Bids
        // if (bid === 0 && settings.ruleNil) {
        //     if (books === 0) res.points = 100 * mult;
        //     else { res.points = -100 * mult; res.set = true; }
        //     return res;
        // }

        // 10-for-200 Rule
        if (settings.rule10for200 && bid === 10 && books >= 10) {
            res.points = 200 * mult;
                            res.bags = books - bid;
                res.points += res.bags;

            return res;
        }

        // Standard Scoring
        if (books >= bid) {
            res.points = (bid * 10) * mult;
            if (settings.ruleBags) {
                res.bags = books - bid;
                res.points += res.bags;
            }
        } else {
            res.points = -(bid * 10) * mult;
            res.set = true;
        }
        return res;
    },

    submitHand() {
        const bids = [parseInt(document.getElementById('bidT1').value), parseInt(document.getElementById('bidT2').value)];
        const books = [parseInt(document.getElementById('booksT1').value), parseInt(document.getElementById('booksT2').value)];
        const blinds = [document.getElementById('blindT1').checked, document.getElementById('blindT2').checked];
        const points = [0,0];

        this.game.teams.forEach((team, i) => {
            const res = this.calculateTeamHand(bids[i], books[i], blinds[i], this.game.settings);
            
            points[i] = res.points;
            team.score += res.points;
            team.bags += res.bags;
            if (res.set) team.sets++;

            // 10-Bag Penalty & Reset Logic
            if (this.game.settings.bagRule === 'penalty' && team.bags >= 10) {
                team.score -= 100;
                team.bags = 0; // Reset exactly to zero
            }
        });

        this.game.history.unshift({ bids, books, blinds, points, scores: [this.game.teams[0].score, this.game.teams[1].score] });
        this.modal.hide();
        this.checkGameOver();
        this.saveAndRefresh();
        this.resetModal();
    },

    checkGameOver() {
        const [t1, t2] = this.game.teams;
        const winScore = this.game.settings.winningScore;
        let winner = null;

        // Check 3-Set Rule
        if (this.game.settings.rule3Set) {
            if (t1.sets >= 3) winner = t2.name;
            if (t2.sets >= 3) winner = t1.name;
        }

        // Check Score (after potential set loss)
        if (!winner) {
            if (t1.score >= winScore || t2.score >= winScore) {
                winner = (t1.score > t2.score) ? t1.name : t2.name;
            }
        }

        if (winner) {
            alert(`GAME OVER! ${winner} Wins!`);
            this.resetGame();
        }
    },

    saveAndRefresh() {
        localStorage.setItem('spadesGame', JSON.stringify(this.game));
        this.render();
    },

    render() {
        const [t1, t2] = this.game.teams;
        document.getElementById('displayT1Name').innerText = t1.name;
        document.getElementById('displayT2Name').innerText = t2.name;
        document.getElementById('scoreT1').innerText = t1.score;
        document.getElementById('scoreT2').innerText = t2.score;
        document.getElementById('bagsT1').innerText = t1.bags;
        document.getElementById('bagsT2').innerText = t2.bags;
        document.getElementById('setsT1Display').innerText = `Sets: ${t1.sets}`;
        document.getElementById('setsT2Display').innerText = `Sets: ${t2.sets}`;

        // Hide bags if rule is "none"
        const bagClass = this.game.settings.bagRule === 'none' ? 'd-none' : '';
        document.getElementById('bagContainerT1').className = `text-muted ${bagClass}`;
        document.getElementById('bagContainerT2').className = `text-muted ${bagClass}`;

        // History
        const list = document.getElementById('historyList');
        list.innerHTML = this.game.history.map(h => `
            <div class="list-group-item d-flex justify-content-between align-items-center history-item">
                <div>${h.points[0] > 0 ? '+' : ''}${h.points[0]}</div>
                <div class="fw-bold">${h.scores[0]} | ${h.scores[1]}</div>
                <div>${h.points[1] > 0 ? '+' : ''}${h.points[1]}</div>
                <!-- <div>Bid ${h.bids[1]} (${h.books[1]})</div> -->
            </div>
        `).join('');
    },

    showHandModal() {
        document.getElementById('modalT1Name').innerText = this.game.teams[0].name;
        document.getElementById('modalT2Name').innerText = this.game.teams[1].name;
        this.modal.show();
    },

    // showModal(type) {
    //     // Show/Hide inputs based on type ('bid' or 'books')
    //     const bidInputs = document.querySelectorAll('.bid-input-group');
    //     const bookInputs = document.querySelectorAll('.book-input-group');
        
    //     if (type === 'bid') {
    //         bidInputs.forEach(el => el.classList.remove('d-none'));
    //         bookInputs.forEach(el => el.classList.add('d-none'));
    //     } else {
    //         bidInputs.forEach(el => el.classList.add('d-none'));
    //         bookInputs.forEach(el => el.classList.remove('d-none'));
    //     }
    //     this.modal.show();
    // },

    resetModal() {
        ['bidT1', 'bidT2', 'booksT1', 'booksT2'].forEach(id => document.getElementById(id).value = '');
        document.getElementById('blindT1').checked = false;
        document.getElementById('blindT2').checked = false;
    },

    resetGame() {
        localStorage.removeItem('spadesGame');
        location.reload();
    }
};

app.init();