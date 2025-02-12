function App() {
  const [text, setText] = React.useState('');
  const [status, setStatus] = React.useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("Posting comment...");
    // Create the metadata comment as a document with a single paragraph.
    const content = { 
      type: "document", 
      children: [
        {
          type: "paragraph",
          children: [
            { type: "text", text }
          ]
        }
      ]
    };

    try {
      if (window.websim && typeof window.websim.createComment === 'function') {
        // Get the current project and use its id to post the comment.
        const project = await window.websim.getCurrentProject();
        await window.websim.createComment(project.id, { content: JSON.stringify(content) });
        setStatus("Comment posted successfully!");
      } else {
        // Fallback: simulate posting a comment (e.g. log the metadata)
        console.log("Metadata comment created:", content);
        setStatus("Simulated comment (no API available).");
      }
    } catch (error) {
      console.error("Error posting comment:", error);
      setStatus("Error posting comment.");
    }
    setText('');
  };

  return (
    <div className="container">
      <h1>Post a Comment</h1>
      <form onSubmit={handleSubmit}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter your comment..."
          rows="4"
        />
        <button type="submit">Post Comment</button>
      </form>
      {status && <p>{status}</p>}
    </div>
  );
}

ReactDOM.render(<App />, document.getElementById('root'));