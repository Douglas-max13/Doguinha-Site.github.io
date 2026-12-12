// Navegação do Carrossel
const items = document.querySelectorAll('.carrossel-item');
let currentItem = 0;

document.getElementById('prevBtn').addEventListener('click', () => {
  items[currentItem].classList.remove('active');
  currentItem = (currentItem === 0) ? items.length - 1 : currentItem - 1;
  items[currentItem].classList.add('active');
});

document.getElementById('nextBtn').addEventListener('click', () => {
  items[currentItem].classList.remove('active');
  currentItem = (currentItem === items.length - 1) ? 0 : currentItem + 1;
  items[currentItem].classList.add('active');
});

// Gerenciar Curtidas
document.querySelectorAll('.like-btn').forEach((button, index) => {
  const postId = `post-${index}`;
  const countSpan = button.nextElementSibling;

  // Recuperar curtidas salvas
  const savedLikes = localStorage.getItem(postId) || 0;
  countSpan.textContent = savedLikes;

  button.addEventListener('click', () => {
    let count = parseInt(countSpan.textContent) + 1;
    countSpan.textContent = count;
    localStorage.setItem(postId, count); // Salvar curtidas
  });
});

// Supabase: configure a URL do projeto e a chave publicável.
const SUPABASE_URL = 'https://tnbezxsehuqdvhrlmuvw.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_d8iVduLZZo2O7AFqyZdhMQ_MhGa-e4j';
const COMMENT_POST_ID = 'post-0';
const COMMENTS_API_URL = `${SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/comments`;
const isSupabaseConfigured =
  SUPABASE_URL.startsWith('https://') && SUPABASE_PUBLISHABLE_KEY.trim().length > 0;

const commentForm = document.querySelector('.comentarios');

if (commentForm) {
  const commentInput = commentForm.querySelector('.comentario-input');
  const commentButton = commentForm.querySelector('.comentar-btn');
  const commentStatus = commentForm.querySelector('.comentarios-status');
  const commentList = commentForm.querySelector('.lista-comentarios');
  const supabaseHeaders = {
    apikey: SUPABASE_PUBLISHABLE_KEY
  };

  function displayComment(comment) {
    const item = document.createElement('li');
    item.textContent = comment.content;
    commentList.appendChild(item);
  }

  async function loadComments() {
    commentStatus.textContent = 'Carregando comentários...';

    try {
      const query = new URLSearchParams({
        select: 'id,content,created_at',
        post_id: `eq.${COMMENT_POST_ID}`,
        order: 'created_at.asc'
      });
      const response = await fetch(`${COMMENTS_API_URL}?${query}`, {
        headers: supabaseHeaders
      });

      if (!response.ok) {
        throw new Error(`Supabase respondeu ${response.status}: ${await response.text()}`);
      }

      const comments = await response.json();
      if (!Array.isArray(comments)) {
        throw new Error('A resposta do Supabase não contém uma lista de comentários.');
      }

      commentList.textContent = '';
      comments.forEach(displayComment);
      commentStatus.textContent = comments.length === 0
        ? 'Ainda não há comentários. Seja o primeiro!'
        : '';
    } catch (error) {
      console.error('Não foi possível carregar os comentários:', error);
      commentStatus.textContent = 'Não foi possível carregar os comentários. Tente novamente mais tarde.';
    }
  }

  commentForm.addEventListener('submit', async event => {
    event.preventDefault();
    const content = commentInput.value.trim();

    if (!content || content.length > 1000) {
      commentStatus.textContent = 'Escreva um comentário com até 1000 caracteres.';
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
        body: JSON.stringify({
          post_id: COMMENT_POST_ID,
          content
        })
      });

      if (!response.ok) {
        throw new Error(`Supabase respondeu ${response.status}: ${await response.text()}`);
      }

      const insertedComments = await response.json();
      if (!Array.isArray(insertedComments) || !insertedComments[0]) {
        throw new Error('O Supabase não confirmou o comentário enviado.');
      }

      displayComment(insertedComments[0]);
      commentInput.value = '';
      commentStatus.textContent = 'Comentário publicado.';
    } catch (error) {
      console.error('Não foi possível publicar o comentário:', error);
      commentStatus.textContent = 'Não foi possível publicar. Verifique a conexão e tente novamente.';
    } finally {
      commentButton.disabled = false;
    }
  });

  if (isSupabaseConfigured) {
    loadComments();
  } else {
    commentInput.disabled = true;
    commentButton.disabled = true;
    commentStatus.textContent = 'Configure a URL e a chave publicável do Supabase em script.js para ativar os comentários.';
  }
}
