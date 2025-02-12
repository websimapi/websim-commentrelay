function App() {
  const [tickets, setTickets] = React.useState([]);
  const [newTicket, setNewTicket] = React.useState('');
  const [newCategory, setNewCategory] = React.useState('General Inquiry');
  const [newLink, setNewLink] = React.useState('');
  const [room, setRoom] = React.useState(null);
  const [isAdmin, setIsAdmin] = React.useState(false);

  // Initialize WebsimSocket room and subscribe to ticket updates.
  React.useEffect(() => {
    const initRoom = async () => {
      const newRoom = new WebsimSocket();
      setRoom(newRoom);
      newRoom.collection('comment').subscribe(setTickets);
    };
    initRoom();
  }, []);

  // Check admin/moderator status every second (only "synthi" should see the panel)
  React.useEffect(() => {
    const checkAdmin = async () => {
      try {
        if (window.websim && typeof window.websim.getUser === 'function') {
          const user = await window.websim.getUser();
          setIsAdmin(user && user.username === "synthi");
        } else {
          setIsAdmin(false);
        }
      } catch (error) {
        console.error("Error checking admin status:", error);
        setIsAdmin(false);
      }
    };
    checkAdmin();
    const intervalId = setInterval(checkAdmin, 1000);
    return () => clearInterval(intervalId);
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (newTicket.trim() !== '' && room) {
      await room.collection('comment').create({ message: newTicket, category: newCategory, link: newLink });
      setNewTicket('');
      setNewCategory('General Inquiry');
      setNewLink('');
    }
  };

  // Handler for deleting a ticket (admin only) that removes it from the database.
  const handleDeleteTicket = async (ticketId) => {
    if (room) {
      await room.collection('comment').delete(ticketId);
      console.log("Ticket deleted:", ticketId);
    }
  };

  return (
    <div className="container">
      <h1>Websim Help Forum</h1>
      <form className="ticket-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={newTicket}
          onChange={(e) => setNewTicket(e.target.value)}
          placeholder="Enter your ticket message..."
        />
        <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
          <option value="General Inquiry">General Inquiry</option>
          <option value="Bug">Bug</option>
          <option value="Feature Request">Feature Request</option>
          <option value="Support">Support</option>
          <option value="Other">Other</option>
        </select>
        <input
          type="url"
          value={newLink}
          onChange={(e) => setNewLink(e.target.value)}
          placeholder="Optional link (http://...)" 
        />
        <button type="submit">Submit Ticket</button>
      </form>
      {isAdmin && (
        <AdminPanel tickets={tickets} onDeleteTicket={handleDeleteTicket} />
      )}
      <div>
        {tickets.map(ticket => (
          <Ticket key={ticket.id} ticket={ticket} />
        ))}
      </div>
    </div>
  );
}

function Ticket({ ticket }) {
  return (
    <div className="ticket">
      <div className="ticket-author">
        <img 
          className="ticket-author-avatar" 
          src={`https://images.websim.ai/avatar/${ticket.username}`} 
          alt={ticket.username} 
        />
        <span className="ticket-author-username">{ticket.username}</span>
      </div>
      <div className="ticket-header">
        <span>{new Date(ticket.createdAt).toLocaleString()}</span>
      </div>
      <p className="ticket-message">{ticket.message}</p>
      {ticket.link && (
         <p className="ticket-link">
           <a href={ticket.link} target="_blank" rel="noopener noreferrer">{ticket.link}</a>
         </p>
      )}
      <p className="ticket-category"><em>Category: {ticket.category}</em></p>
    </div>
  );
}

function AdminPanel({ tickets, onDeleteTicket }) {
  return (
    <div className="admin-panel">
      <h2>Moderator/Admin Panel</h2>
      {tickets.length === 0 ? (
        <p>No tickets to moderate.</p>
      ) : (
        tickets.map(ticket => (
          <div className="admin-ticket" key={ticket.id}>
            <div>
              <strong>{ticket.username}</strong>: {ticket.message}
              {ticket.link && (
                <span> - <a href={ticket.link} target="_blank" rel="noopener noreferrer">{ticket.link}</a></span>
              )}
              <br />
              <em>Category: {ticket.category}</em>
            </div>
            <button onClick={() => onDeleteTicket(ticket.id)}>Delete</button>
          </div>
        ))
      )}
    </div>
  );
}

ReactDOM.render(<App />, document.getElementById('root'));