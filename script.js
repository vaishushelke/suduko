const $ = (sel, root=document) => root.querySelector(sel);
    const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

    // Determine subgrid size for a given N
    function subgridDims(N){
      if(N === 9) return {r:3, c:3};
      if(N === 6) return {r:2, c:3};
      if(N === 4) return {r:2, c:2};
      return {r:1, c:1}; // N === 3 or fallback
    }

    // Shuffle array (Fisher–Yates)
    function shuffle(arr){
      for(let i=arr.length-1;i>0;i--){
        const j = Math.floor(Math.random()*(i+1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }

    // Generate a complete valid solution grid using backtracking
    function generateSolution(N){
      const {r: br, c: bc} = subgridDims(N);
      const grid = Array.from({length:N}, ()=>Array(N).fill(0));
      const nums = Array.from({length:N}, (_,i)=>i+1);

      function isSafe(row,col,val){
        // Row & Col
        for(let k=0;k<N;k++){
          if(grid[row][k]===val || grid[k][col]===val) return false;
        }
        // Box
        const sr = Math.floor(row/br)*br;
        const sc = Math.floor(col/bc)*bc;
        for(let i=0;i<br;i++) for(let j=0;j<bc;j++){
          if(grid[sr+i][sc+j]===val) return false;
        }
        return true;
      }

      function backtrack(cell=0){
        if(cell===N*N) return true;
        const row = Math.floor(cell/N), col = cell%N;
        const order = shuffle(nums.slice());
        for(const val of order){
          if(isSafe(row,col,val)){
            grid[row][col]=val;
            if(backtrack(cell+1)) return true;
            grid[row][col]=0;
          }
        }
        return false;
      }

      backtrack();
      return grid;
    }

    // Build a puzzle by removing numbers from a full solution
    function buildPuzzle(solution, N){
      const puzzle = solution.map(r=>r.slice());
      // removal counts tuned per size to make it playable while quick to generate
      const removalsByN = {3: 3, 4: 6, 6: 14, 9: 40};
      let toRemove = removalsByN[N] ?? Math.floor(N*N*0.5);

      // Remove symmetrically for nicer look
      while(toRemove>0){
        const r = Math.floor(Math.random()*N);
        const c = Math.floor(Math.random()*N);
        if(puzzle[r][c]!==0){
          puzzle[r][c]=0;
          const rr = N-1-r, cc = N-1-c;
          if(puzzle[rr][cc]!==0){ puzzle[rr][cc]=0; if(toRemove>1) toRemove--; }
          toRemove--;
        }
      }
      return puzzle;
    }

    // Solver with option to count solutions and to get a hint
    function solve(grid){
      const N = grid.length;
      const {r: br, c: bc} = subgridDims(N);
      function isSafe(row,col,val){
        for(let k=0;k<N;k++) if(grid[row][k]===val || grid[k][col]===val) return false;
        const sr = Math.floor(row/br)*br, sc = Math.floor(col/bc)*bc;
        for(let i=0;i<br;i++) for(let j=0;j<bc;j++) if(grid[sr+i][sc+j]===val) return false;
        return true;
      }
      function findEmpty(){
        for(let i=0;i<N;i++) for(let j=0;j<N;j++) if(grid[i][j]===0) return [i,j];
        return null;
      }
      function backtrack(){
        const cell = findEmpty();
        if(!cell) return true;
        const [r,c] = cell;
        for(let v=1; v<=N; v++){
          if(isSafe(r,c,v)){
            grid[r][c]=v;
            if(backtrack()) return true;
            grid[r][c]=0;
          }
        }
        return false;
      }
      return backtrack();
    }

    // Validate current board state
    function validate(grid){
      const N = grid.length; const issues = [];
      const {r: br, c: bc} = subgridDims(N);
      // rows
      for(let i=0;i<N;i++){
        const seen = new Set();
        for(let j=0;j<N;j++){
          const v=grid[i][j]; if(v===0) continue; if(seen.has(v)) issues.push([i,j]); else seen.add(v);
        }
      }
      // cols
      for(let j=0;j<N;j++){
        const seen = new Set();
        for(let i=0;i<N;i++){
          const v=grid[i][j]; if(v===0) continue; if(seen.has(v)) issues.push([i,j]); else seen.add(v);
        }
      }
      // boxes
      for(let sr=0; sr<N; sr+=br){
        for(let sc=0; sc<N; sc+=bc){
          const seen = new Set();
          for(let i=0;i<br;i++) for(let j=0;j<bc;j++){
            const r=sr+i, c=sc+j, v=grid[r][c];
            if(v===0) continue; if(seen.has(v)) issues.push([r,c]); else seen.add(v);
          }
        }
      }
      return issues; // list of cells that violate constraints
    }

    // ---------------------------
    // UI Rendering
    // ---------------------------
    const levelEl = $('#level');
    const boardEl = $('#board');
    const timerEl = $('#timer');
    const btnNew = $('#newGame');
    const btnCheck = $('#check');
    const btnSolve = $('#solve');
    const btnHint = $('#hint');

    let N = 9;
    let solution = null; // 2D array
    let puzzle = null;   // 2D array
    let fixed = null;    // boolean matrix for prefilled
    let timer = 0, timerId = null;

    function formatTime(t){
      const m = String(Math.floor(t/60)).padStart(2,'0');
      const s = String(t%60).padStart(2,'0');
      return `${m}:${s}`;
    }

    function startTimer(){
      clearInterval(timerId);
      timer = 0; timerEl.textContent = formatTime(timer);
      timerId = setInterval(()=>{ timer++; timerEl.textContent = formatTime(timer); }, 1000);
    }

    function stopTimer(){ clearInterval(timerId); timerId=null; }

    function makeGrid(N){
      boardEl.innerHTML = '';
      const g = document.createElement('div');
      g.className = 'grid';
      g.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
      g.style.gridTemplateRows = `repeat(${N}, 1fr)`;

      const {r: br, c: bc} = subgridDims(N);

      for(let i=0;i<N;i++){
        for(let j=0;j<N;j++){
          const cell = document.createElement('div');
          cell.className = 'cell';
          cell.tabIndex = 0;
          cell.dataset.row = i; cell.dataset.col = j;
          cell.addEventListener('click', ()=> focusCell(cell));
          cell.addEventListener('keydown', onKey);
          g.appendChild(cell);
        }
      }

      // subgrid borders via overlay: add thick borders between boxes
      const gridPx = N*50; // approx, but we use box-shadow for crispness
      g.style.gap = '0px';
      // add a class to all cells at subgrid boundaries for visual separation
      const cells = g.children;
      for(let i=0;i<N;i++){
        for(let j=0;j<N;j++){
          const idx = i*N + j;
          const el = cells[idx];
          const top = i%br===0; const left = j%bc===0;
          const right = j%bc===bc-1; const bottom = i%br===br-1;
          let inset = [];
          if(top) inset.push('0 2px 0 0 var(--grid)');
          if(left) inset.push('2px 0 0 0 var(--grid)');
          if(right) inset.push('calc(-2px) 0 0 0 var(--grid) inset');
          if(bottom) inset.push('0 calc(-2px) 0 0 var(--grid) inset');
          if(inset.length){ el.style.boxShadow = inset.join(', '); }
        }
      }

      boardEl.appendChild(g);
    }

    function renderPuzzle(){
      const cells = $$('.cell', boardEl);
      cells.forEach((cell)=>{
        const r = +cell.dataset.row, c = +cell.dataset.col;
        const v = puzzle[r][c];
        cell.textContent = v? String(v) : '';
        cell.classList.toggle('prefilled', v!==0);
      });
    }

    function focusCell(el){
      $$('.cell').forEach(c=>c.classList.remove('same','related'));
      el.focus();
      const val = el.textContent.trim();
      const r = +el.dataset.row, c = +el.dataset.col;
      // highlight same number
      if(val){ $$('.cell').forEach(c=>{ if(c.textContent.trim()===val) c.classList.add('same'); }); }
      // highlight related row/col/box
      const {r: br, c: bc} = subgridDims(N);
      $$('.cell').forEach(c=>{
        const rr = +c.dataset.row, cc = +c.dataset.col;
        const sameRow = rr===r, sameCol = cc===c;
        const sameBox = Math.floor(rr/br)===Math.floor(r/br) && Math.floor(cc/bc)===Math.floor(c/bc);
        if(sameRow || sameCol || sameBox) c.classList.add('related');
      });
    }

    function onKey(e){
      const el = e.currentTarget;
      const r = +el.dataset.row, c = +el.dataset.col;
      if(puzzle[r][c]!==0) return; // can't edit prefilled

      if(e.key==='Backspace' || e.key==='Delete' || e.key==='0'){
        el.textContent=''; e.preventDefault();
        return;
      }
      if(/^\d$/.test(e.key)){
        const num = +e.key;
        if(num>=1 && num<=N){ el.textContent = String(num); }
        e.preventDefault();
      }
      // arrows navigation
      const idx = r*N + c;
      const cells = $$('.cell');
      if(e.key==='ArrowRight'){ cells[Math.min(idx+1, cells.length-1)].focus(); e.preventDefault(); }
      if(e.key==='ArrowLeft'){ cells[Math.max(idx-1, 0)].focus(); e.preventDefault(); }
      if(e.key==='ArrowUp'){ const t = idx-N; if(t>=0) cells[t].focus(); e.preventDefault(); }
      if(e.key==='ArrowDown'){ const t = idx+N; if(t<cells.length) cells[t].focus(); e.preventDefault(); }
    }

    function readUserGrid(){
      const g = Array.from({length:N}, ()=>Array(N).fill(0));
      $$('.cell').forEach(el=>{ const r=+el.dataset.row, c=+el.dataset.col; const v=+el.textContent.trim(); g[r][c] = Number.isFinite(v)&&v>0? v:0; });
      return g;
    }

    function applyConflicts(cells){
      $$('.cell').forEach(c=>c.classList.remove('conflict','correct'));
      cells.forEach(([r,c])=>{
        const el = $(`.cell[data-row="${r}"][data-col="${c}"]`);
        if(el) el.classList.add('conflict');
      });
    }

    function markCorrect(){
      const g = readUserGrid();
      $$('.cell').forEach(el=>{
        const r=+el.dataset.row, c=+el.dataset.col;
        if(puzzle[r][c]!==0) return;
        if(g[r][c]!==0 && solution && g[r][c]===solution[r][c]) el.classList.add('correct');
      })
    }

    function newGame(){
      N = parseInt(levelEl.value, 10);
      makeGrid(N);
      solution = generateSolution(N);
      puzzle = buildPuzzle(solution, N);
      renderPuzzle();
      startTimer();
    }

    function checkBoard(){
      const g = readUserGrid();
      const issues = validate(g);
      applyConflicts(issues);
      markCorrect();
      // win detection
      const filled = g.every(row=>row.every(v=>v!==0));
      if(filled && issues.length===0){
        stopTimer();
        setTimeout(()=>{
          alert(`🎉 You solved it in ${formatTime(timer)}!`);
        }, 30);
      }
    }

    function giveHint(){
      // fill one empty cell with the solution value
      const g = readUserGrid();
      const empties = [];
      for(let i=0;i<N;i++) for(let j=0;j<N;j++) if(g[i][j]===0) empties.push([i,j]);
      if(!empties.length) return;
      const [r,c] = empties[Math.floor(Math.random()*empties.length)];
      const el = $(`.cell[data-row="${r}"][data-col="${c}"]`);
      el.textContent = String(solution[r][c]);
      el.classList.add('correct');
    }

    function revealSolution(){
      const cells = $$('.cell');
      cells.forEach(el=>{
        const r=+el.dataset.row, c=+el.dataset.col;
        el.textContent = String(solution[r][c]);
        el.classList.remove('conflict');
      });
      stopTimer();
    }

    // wire buttons
    btnNew.addEventListener('click', newGame);
    btnCheck.addEventListener('click', checkBoard);
    btnHint.addEventListener('click', giveHint);
    btnSolve.addEventListener('click', revealSolution);
    levelEl.addEventListener('change', newGame);

    // boot
    newGame();