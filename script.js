document.addEventListener('DOMContentLoaded', function() {
  // Initialize the WebsimSocket room.
  const room = new WebsimSocket();

  // Get form elements.
  const form = document.getElementById('commentForm');
  const commentInput = document.getElementById('commentInput');
  const messageDiv = document.getElementById('message');

  // Listen for the form submit event.
  form.addEventListener('submit', async function(event) {
    event.preventDefault();
    const text = commentInput.value.trim();
    if (!text) return;

    try {
      // Create a new comment using the raw text input.
      await room.collection('comment').create({ message: text });
      messageDiv.textContent = "Comment created successfully!";
      commentInput.value = '';
    } catch (error) {
      console.error('Error creating comment:', error);
      messageDiv.textContent = "Error creating comment. Please try again.";
    }
  });
});