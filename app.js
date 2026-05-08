const app = {
    game: null,
    modal: null,

    init() {
        this.modal = new bootstrap.Modal(document.getElementById('bidModal'));
        const saved = localStorage.getItem('spadesGame');
        if (saved) {
            this.game = JSON.parse(saved);
            this.render();
            document.getElementById('setupView').classList.add('d-none');
            document.getElementById('gameView').classList.remove('d-none');
        }
        this.toggleButtons('bids');
    },

    startGame() {
        this.game = {
            settings: {
                winningScore: parseInt(document.getElementById('winningScoreInput').value) || 500,
                ruleBags: document.getElementById('ruleBags').checked,
                rule10for200: document.getElementById('rule10for200').checked,
                rule3Set: document.getElementById('rule3Set').checked,
                ruleBlind: document.getElementById('ruleBlind').checked,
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
        toggleButtons('bids');
    },

    // CORE SCORING ENGINE
    calculateTeamHand(bid, books, isBlind, settings) {
        let res = { points: 0, bags: 0, set: false };
        const mult = isBlind ? 2 : 1;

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

    submitBid() {
        const bids = [parseInt(document.getElementById('bidT1').value), parseInt(document.getElementById('bidT2').value)];
        const blinds = [document.getElementById('blindT1').checked, document.getElementById('blindT2').checked];

        document.getElementById('bidT1Display').innerText = `Bid: ${bids[0]}`;
        document.getElementById('bidT2Display').innerText = `Bid: ${bids[1]}`;
        
        // document.getElementById('recordBids').disabled = true;
        // document.getElementById('recordBooks').disabled = false;
        this.toggleButtons('books');
        this.modal.hide();
        this.saveAndRefresh();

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
            // if (this.game.settings.bagRule === 'penalty' && team.bags >= 10) {
            if (this.game.settings.ruleBags && team.bags >= 10) {
                team.score -= 100;
                team.bags -= 10; // Subtract 10 bags, but keep excess
                // team.bags = 0; // Reset exactly to zero
            }
        });

        this.game.history.unshift({ bids, books, blinds, points, scores: [this.game.teams[0].score, this.game.teams[1].score] });
        
        document.getElementById('bidT1Display').innerHTML = "&nbsp";
        document.getElementById('bidT2Display').innerHTML = "&nbsp";
        
        // const newGameButton = document.getElementById('btnNewGame');
        // document.getElementById('btnNewGame').classList.toggle("btn-outline-danger");
        // document.getElementById('btnNewGame').classList.toggle("btn-danger");
        // document.getElementById('btnNewGame').disabled = true;
        // document.getElementById('btnNewGame').disabled = true;
        
        
        this.toggleButtons('bids');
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
            // alert(`GAME OVER! ${winner} Wins!`);
            this.resetGame();
            this.toggleButtons('done');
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

        // Hide bags if rule is turned off
        const bagClass = this.game.settings.ruleBags ? '' : 'd-none';
        document.getElementById('bagContainerT1').className = `text-muted ${bagClass}`;
        document.getElementById('bagContainerT2').className = `text-muted ${bagClass}`;
        
        // Hide blind option if rule is turned off
        const blindClass = this.game.settings.ruleBlind ? '' : 'd-none';
        document.getElementById('blind1').className = `form-check form-switch small ${blindClass}`;
        document.getElementById('blind2').className = `form-check form-switch small ${blindClass}`;

        // Change Sets display based on 3-Set rule
        const setClass = this.game.settings.rule3Set ? 'text-danger fw-bold' : '';
        document.getElementById('setsT1Display').className = `${setClass}`;
        document.getElementById('setsT2Display').className = `${setClass}`;
        
        // Show 10 bid with background highlight if 10-for-200 rule is on
        if (this.game.settings.rule10for200) {
            const bids = [document.getElementById('bidT1Display'), document.getElementById('bidT2Display')];

            if (bids[0].textContent.includes('10')) {
              document.getElementById('bidT1Display').style.backgroundColor = 'gold';
            } else if (bids[1].textContent.includes('10')) {
              document.getElementById('bidT2Display').style.backgroundColor = 'gold';
            } else {
              document.getElementById('bidT1Display').style.backgroundColor = '';
              document.getElementById('bidT2Display').style.backgroundColor = '';
            } 
              
              
        }

        
        // History
        const list = document.getElementById('historyList');
        list.innerHTML = this.game.history.map(h => `
            <div class="list-group-item d-flex justify-content-between align-items-center history-item">
                <div>${h.points[0] > 0 ? '+' : ''}${h.points[0]}</div>
                <div class="fw-bold">${h.scores[0]} | ${h.scores[1]}</div>
                <div>${h.points[1] > 0 ? '+' : ''}${h.points[1]}</div>
            </div>
        `).join('');
    },

    showModal(type) {
        // const [t1, t2] = this.game.teams;
        const bids = [parseInt(document.getElementById('bidT1').value), parseInt(document.getElementById('bidT2').value)];

        document.getElementById('modalT1Name').innerText = this.game.teams[0].name;
        document.getElementById('modalT2Name').innerText = this.game.teams[1].name;
        document.getElementById('modalT1Namex').innerText = this.game.teams[0].name;
        document.getElementById('modalT2Namex').innerText = this.game.teams[1].name;

        if (type === 'bids') {
          this.modal = new bootstrap.Modal(document.getElementById('bidModal'));

          document.getElementById('bidT1').value = 7;
          document.getElementById('bidT2').value = 5;
        } else if (type === 'books') {
          this.modal = new bootstrap.Modal(document.getElementById('bookModal'));

          // document.getElementById('bidT1x').value = `${bids[0]}`;
          // document.getElementById('bidT2x').value = `${bids[1]}`;
          // document.getElementById('bidT2x').innerText = `Bid: ${bids[1]}`;

          document.getElementById('booksT1').value = bids[0];
          document.getElementById('booksT2').value = bids[1];
        } else if (type === 'history') {
          this.modal = new bootstrap.Modal(document.getElementById('historyModal'));
        }
        this.modal.show();
    },

    resetModal() {
        ['bidT1', 'bidT2', 'booksT1', 'booksT2'].forEach(id => document.getElementById(id).value = '');
        document.getElementById('blindT1').checked = false;
        document.getElementById('blindT2').checked = false;
    },

    resetGame() {
        localStorage.removeItem('spadesGame');
        location.reload();
        // this.toggleButtons('done');
        
        // document.getElementById('recordBids').disabled = true;
        // document.getElementById('recordBooks').disabled = true;
    },

    // Generic function to increment or decrement a number input
  changeValue(inputId, amount) {
    const input = document.getElementById(inputId);
    let currentValue = parseInt(input.value) || 0;
    let newValue = currentValue + amount;
    input.value = newValue;
    document.getElementById(inputId).value = newValue;

    // Optional: Keep the value within specified bounds
    // if (newValue >= min && newValue <= max) {
    //     input.value = newValue;
    // }
  },

  toggleButtons(type) {
    const bidsBtn = document.getElementById('recordBids');
    const booksBtn = document.getElementById('recordBooks');

    if (type === 'bids') {
      // Enable Bids button, disable Books button
      bidsBtn.disabled = false;
      bidsBtn.classList.add("btn-primary");
      bidsBtn.classList.remove("btn-outline-primary");
      booksBtn.disabled = true;
      booksBtn.classList.remove("btn-success");
      booksBtn.classList.add("btn-outline-success");
    } else if (type === 'books') {
      // Enable Books button, disable Bids button
      booksBtn.disabled = false;
      booksBtn.classList.add("btn-success");
      booksBtn.classList.remove("btn-outline-success");
      bidsBtn.disabled = true;
      bidsBtn.classList.remove("btn-primary");
      bidsBtn.classList.add("btn-outline-primary");
    } else if (type === 'done') {
      // Game is done, disable both buttons
      bidsBtn.disabled = true;
      bidsBtn.classList.remove("btn-primary");
      bidsBtn.classList.add("btn-outline-primary");
      booksBtn.disabled = true;
      booksBtn.classList.remove("btn-success");
      booksBtn.classList.add("btn-outline-success");
    }
  }
};

app.init();