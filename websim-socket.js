// Removed ES6 module exports and attached WebsimSocket to the global window.
// Updated to use the fetch API as a fallback when window.websim functions are not available.

/**
 * A helper function that parses raw text input into a document structure.
 * This returns an object with the format:
 * {
 *   "type": "document",
 *   "children": [
 *     {
 *       "type": "paragraph",
 *       "children": [
 *         { "type": "text", "text": "Your text here" }
 *       ]
 *     }
 *   ]
 * }
 */
function parseTextToDocument(text) {
  return {
    type: "document",
    children: [
      {
        type: "paragraph",
        children: [
          {
            type: "text",
            text: text.trim()
          }
        ]
      }
    ]
  };
}

class WebsimSocket {
  constructor() {
    this.callbacks = {};
    this.collections = {};
  }

  collection(collectionName) {
    if (!this.collections[collectionName]) {
      this.collections[collectionName] = new Collection(collectionName, this);
    }
    return this.collections[collectionName];
  }
}

class Collection {
  constructor(name, room) {
    this.name = name;
    this.room = room;
    this.data = [];
    this.subscribers = [];
    this.fetchData();
  }

  async fetchData() {
    try {
      const project = await window.websim.getCurrentProject();
      const projectId = project.id;
      let data;
      if (window.websim && typeof window.websim.getComments === 'function') {
        data = await window.websim.getComments(projectId);
      } else {
        const response = await fetch(`/api/v1/projects/${projectId}/comments`);
        const json = await response.json();
        // Assume API returns an object with "comments" containing a "data" array.
        data = { comments: json.comments && json.comments.data ? json.comments.data : [] };
      }
      // Map fetched comments into our local structure.
      this.data = data.comments.map(({ comment }) => {
        // Now we assume comment.content is a plain text string.
        return {
          message: typeof comment.content === 'string' ? comment.content : '',
          username: comment.author.username,
          id: comment.id,
          createdAt: comment.created_at
        };
      }).reverse();
      this.triggerSubscribers();
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  }

  async create(data) {
    try {
      const project = await window.websim.getCurrentProject();
      const projectId = project.id;
      // Instead of converting to a JSON document structure, store the raw text input.
      const content = data.message.trim();

      let commentResponse;
      if (window.websim && typeof window.websim.createComment === 'function') {
        commentResponse = await window.websim.createComment(projectId, { content });
      } else {
        const response = await fetch(`/api/v1/projects/${projectId}/comments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ content })
        });
        commentResponse = await response.json();
      }
      const comment = commentResponse.comment;
      // Create new comment object using raw text from comment.content.
      const newComment = {
        message: typeof comment.content === 'string' ? comment.content : '',
        username: comment.author.username,
        id: comment.id || crypto.randomUUID(),
        createdAt: comment.created_at
      };
      this.data.push(newComment);
      this.triggerSubscribers();
    } catch (error) {
      console.error('Error creating comment:', error);
      throw error;
    }
  }

  async update(id, newData) {
    // Implement update functionality if needed.
  }

  async delete(id) {
    try {
      const project = await window.websim.getCurrentProject();
      const projectId = project.id;
      let deleteResponse;
      if (window.websim && typeof window.websim.deleteComment === 'function') {
        deleteResponse = await window.websim.deleteComment(projectId, id);
      } else {
        const response = await fetch(`/api/v1/projects/${projectId}/comments/${id}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        deleteResponse = await response.json();
      }
      // Remove comment from local data.
      this.data = this.data.filter(comment => comment.id !== id);
      this.triggerSubscribers();
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  }

  getList() {
    return this.data;
  }

  subscribe(callback) {
    this.subscribers.push(callback);
    callback(this.data); // Immediately call with current data.
    return () => {
      this.subscribers = this.subscribers.filter(sub => sub !== callback);
    };
  }

  triggerSubscribers() {
    this.subscribers.forEach(sub => sub(this.data));
  }

  filter() {
    return this;
  }
}

window.WebsimSocket = WebsimSocket;