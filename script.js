// Menu responsivo
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
  });
}

// Carrossel com navegação por teclado
const items = Array.from(document.querySelectorAll('.carrossel-item'));
const prevButton = document.getElementById('prevBtn');
const nextButton = document.getElementById('nextBtn');
let currentItem = 0;

function showItem(index) {
  if (items.length === 0) return;

  items[currentItem].classList.remove('active');
  items[currentItem].querySelectorAll('video').forEach(video => video.pause());
  currentItem = (index + items.length) % items.length;
  items[currentItem].classList.add('active');
}

if (items.length > 0) {
  prevButton?.addEventListener('click', () => showItem(currentItem - 1));
  nextButton?.addEventListener('click', () => showItem(currentItem + 1));
  document.querySelector('.carrossel')?.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showItem(currentItem - 1);
    if (event.key === 'ArrowRight') showItem(currentItem + 1);
  });
}

// Curtidas persistidas no navegador
document.querySelectorAll('.like-btn').forEach((button, index) => {
  const postId = `post-${index}`;
  const countSpan = button.parentElement.querySelector('.likes-count');
  const savedLikes = Number.parseInt(localStorage.getItem(postId) || '0', 10);
  const savedLiked = localStorage.getItem(`${postId}-liked`) === 'true';
  const safeLikes = Number.isFinite(savedLikes) ? savedLikes : 0;

  countSpan.textContent = String(safeLikes);
  if (savedLiked) {
    button.classList.add('active');
    button.setAttribute('aria-pressed', 'true');
    button.textContent = '♥ Curtido';
  }

  button.addEventListener('click', () => {
    const isLiked = button.getAttribute('aria-pressed') === 'true';
    const currentLikes = Number.parseInt(countSpan.textContent || '0', 10);
    const nextLikes = Math.max(0, currentLikes + (isLiked ? -1 : 1));

    countSpan.textContent = String(nextLikes);
    button.classList.toggle('active', !isLiked);
    button.setAttribute('aria-pressed', String(!isLiked));
    button.textContent = isLiked ? '♡ Curtir' : '♥ Curtido';
    localStorage.setItem(postId, String(nextLikes));
    localStorage.setItem(`${postId}-liked`, String(!isLiked));
  });
});

// Comentários via Supabase
const SUPABASE_URL = 'https://tnbezxsehuqdvhrlmuvw.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_d8iVduLZZo2O7AFqyZdhMQ_MhGa-e4j';
const COMMENT_POST_ID = 'post-0';
const COMMENTS_API_URL = `${SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/comments`;
const commentForm = document.querySelector('.comentarios');

if (commentForm) {
  const commentInput = commentForm.querySelector('.comentario-input');
  const commentButton = commentForm.querySelector('.comentar-btn');
  const commentStatus = commentForm.querySelector('.comentarios-status');
  const commentList = commentForm.querySelector('.lista-comentarios');
  const supabaseHeaders = { apikey: SUPABASE_PUBLISHABLE_KEY };

  function displayComment(comment) {
    if (!comment?.content) return;
    const item = document.createElement('li');
    item.textContent = comment.content;
    commentList.appendChild(item);
  }

  async function loadComments() {
    commentStatus.textContent = 'Carregando comentários...';
    const query = new URLSearchParams({
      select: 'id,content,created_at',
      post_id: `eq.${COMMENT_POST_ID}`,
      order: 'created_at.asc'
    });

    try {
      const response = await fetch(`${COMMENTS_API_URL}?${query}`, {
        headers: supabaseHeaders
      });
      if (!response.ok) throw new Error(`Supabase respondeu ${response.status}`);

      const comments = await response.json();
      if (!Array.isArray(comments)) throw new Error('Formato de comentários inválido');

      commentList.textContent = '';
      comments.forEach(displayComment);
      commentStatus.textContent = comments.length === 0
        ? 'Ainda não há comentários. Seja o primeiro!'
        : '';
    } catch (error) {
      console.error(error);
      commentStatus.textContent = 'Não foi possível carregar os comentários agora.';
    }
  }

  commentForm.addEventListener('submit', async event => {
    event.preventDefault();
    const content = commentInput.value.trim();

    if (!content) {
      commentStatus.textContent = 'Escreva uma mensagem antes de publicar.';
      commentInput.focus();
      return;
    }

    commentButton.disabled = true;
    commentStatus.textContent = 'Enviando comentário...';

    try {
      const response = await fetch(COMMENTS_API_URL, {
        method: 'POST',
        headers: {
          ...supabaseHeaders,
          'Content-Type': 'application/json',
          Prefer: 'return=representation'
        },
        body: JSON.stringify({ post_id: COMMENT_POST_ID, content })
      });
      if (!response.ok) throw new Error(`Supabase respondeu ${response.status}`);

      const insertedComments = await response.json();
      if (!Array.isArray(insertedComments) || !insertedComments[0]) {
        throw new Error('O comentário não foi confirmado');
      }

      displayComment(insertedComments[0]);
      commentInput.value = '';
      commentStatus.textContent = 'Comentário publicado.';
    } catch (error) {
      console.error(error);
      commentStatus.textContent = 'Não foi possível publicar. Verifique sua conexão.';
    } finally {
      commentButton.disabled = false;
    }
  });

  if (SUPABASE_URL.startsWith('https://') && SUPABASE_PUBLISHABLE_KEY.trim()) {
    loadComments();
  } else {
    commentInput.disabled = true;
    commentButton.disabled = true;
    commentStatus.textContent = 'Comentários indisponíveis no momento.';
  }
}

// Formulário de contato sem backend: prepara uma mensagem copiável
const contactForm = document.getElementById('contact-form');

if (contactForm) {
  contactForm.addEventListener('submit', event => {
    event.preventDefault();
    const name = document.getElementById('contact-name').value.trim();
    const message = document.getElementById('contact-message').value.trim();
    const status = document.getElementById('contact-status');

    if (!name || !message) {
      status.textContent = 'Preencha seu nome e sua mensagem.';
      return;
    }

    const text = `Nome: ${name}\n\n${message}`;
    navigator.clipboard?.writeText(text).then(() => {
      status.textContent = 'Mensagem copiada. Cole-a no canal de contato desejado.';
    }).catch(() => {
      status.textContent = `Mensagem pronta:\n${text}`;
    });
  });
}
