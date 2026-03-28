document.addEventListener('DOMContentLoaded', () => {
  const loginBtn = document.querySelector('[data-go="vote"]');
  const voteBtn = document.querySelector('[data-go="success"]');
  const homeBtns = document.querySelectorAll('[data-go="home"]');
  const exitBtns = document.querySelectorAll('[data-go="login"]');

  if (loginBtn) {
    loginBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'vote.html';
    });
  }

  if (voteBtn) {
    voteBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'success.html';
    });
  }

  homeBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'index.html';
    });
  });

  exitBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'index.html';
    });
  });
});
