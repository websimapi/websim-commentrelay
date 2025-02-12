// Removed ES6 module exports and attached WebsimSocket to the global window.
// Updated to use the fetch API as a fallback when window.websim functions are not available.
// Now the comment/ticket data stores the raw text input along with category and link.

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
      // Map fetched comments into tickets using the raw text input.
      // We safely check that comment.content is a string. If not, we default to an empty string.
      this.data = data.comments
        .map(({ comment }) => {
          return {
            message: typeof comment.content === 'string' ? comment.content : '',
            category: comment.category || 'General Inquiry',
            link: comment.link || '',
            username: comment.author.username,
            id: comment.id,
            createdAt: comment.created_at
          };
        })
        .reverse();
      this.triggerSubscribers();
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  }

  async create(data) {
    try {
      const project = await window.websim.getCurrentProject();
      const projectId = project.id;
      // Use the raw user input directly along with category and link.
      let content = data.message;
      let category = data.category;
      let link = data.link;
      let commentResponse;
      if (window.websim && typeof window.websim.createComment === 'function') {
        commentResponse = await window.websim.createComment(projectId, {
          content,
          category,
          link
        });
      } else {
        const response = await fetch(`/api/v1/projects/${projectId}/comments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ content, category, link })
        });
        commentResponse = await response.json();
      }
      const comment = commentResponse.comment;
      const newTicket = {
        message: typeof comment.content === 'string' ? comment.content : '',
        category: comment.category || 'General Inquiry',
        link: comment.link || '',
        username: comment.author.username,
        id: comment.id || crypto.randomUUID(),
        createdAt: comment.created_at
      };
      this.data.push(newTicket);
      this.triggerSubscribers();
    } catch (error) {
      console.error('Error creating comment:', error);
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
      // Remove ticket from local data.
      this.data = this.data.filter(ticket => ticket.id !== id);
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
    callback(this.data); // Immediately invoke callback with current data.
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