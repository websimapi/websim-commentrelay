// Helper function to extract URLs from text
function extractUrls(text) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  return text.match(urlRegex) || [];
}

function App() {
  const [tickets, setTickets] = React.useState([]);
  const [newTicket, setNewTicket] = React.useState('');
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

  // Check admin/moderator status every second.
  React.useEffect(() => {
    const intervalId = setInterval(async () => {
      try {
        if (window.websim && typeof window.websim.getUser === 'function') {
          const user = await window.websim.getUser();
          // Only show admin panel if the username is exactly "synthi"
          setIsAdmin(user && user.username === "synthi");
        } else {
          setIsAdmin(false);
        }
      } catch (error) {
        console.error("Error checking admin status:", error);
        setIsAdmin(false);
      }
    }, 1000);
    return () => clearInterval(intervalId);
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (newTicket.trim() !== '' && room) {
      await room.collection('comment').create({ message: newTicket });
      setNewTicket('');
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
        <textarea
          value={newTicket}
          onChange={(e) => setNewTicket(e.target.value)}
          placeholder="Enter your ticket message..."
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
  const urls = extractUrls(ticket.message);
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
      {urls.length > 0 && (
        <div className="ticket-links">
          {urls.map((url, index) => (
            <div key={index}>
              <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>
            </div>
          ))}
        </div>
      )}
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
            </div>
            <button onClick={() => onDeleteTicket(ticket.id)}>Delete</button>
          </div>
        ))
      )}
    </div>
  );
}

ReactDOM.render(<App />, document.getElementById('root'));