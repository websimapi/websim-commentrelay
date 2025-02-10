// Removed ES6 module exports and attached WebsimSocket to the global window.
// Updated to use the fetch API as a fallback when window.websim functions are not available.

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
      // Map fetched comments into tickets with our updated structure.
      this.data = data.comments.map(({ comment }) => {
        const children = comment.content.children;
        return {
          message: children[0]?.children[0]?.text || '',
          category: children[1]?.children[0]?.text.replace('Category: ', '') || '',
          link: (children.length > 2 && children[2]?.children && children[2].children[0]?.type === "link")
                    ? children[2].children[0].url : "",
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
      // Build content object array with message, category and an optional link.
      const contentObj = [
        {
          type: "paragraph",
          children: [{ type: "text", text: data.message }]
        },
        {
          type: "paragraph",
          children: [{ type: "text", text: "Category: " + data.category }]
        }
      ];
      if (data.link && data.link.trim() !== "") {
        contentObj.push({
          type: "paragraph",
          children: [{
            type: "link",
            url: data.link,
            children: [{ type: "text", text: data.link }]
          }]
        });
      }
      const content = JSON.stringify({ type: "document", children: contentObj });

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
      const children = comment.content.children;
      const newTicket = {
        message: children[0]?.children[0]?.text || '',
        category: children[1]?.children[0]?.text.replace('Category: ', '') || '',
        link: (children.length > 2 && children[2]?.children && children[2].children[0]?.type === "link")
                ? children[2].children[0].url : "",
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