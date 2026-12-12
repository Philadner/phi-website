import { Link } from 'react-router-dom'

export default function About() {
  return <main id="main-site" className="labs-page about">
    <h1 className="CenterTitle">About</h1>
    <h2 className="HeadingLeft">What can you do here?</h2>
    <p>Find <Link to="/quickl">good websites for school</Link>, play some <Link to="/musicpl">music</Link> or say hi in the <Link to="/chat">chatroom</Link>.</p>
    <h2 className="HeadingLeft">Who writes all those words?</h2>
    <p>You do. <Link to="/add">Add a phrase</Link> and it can turn up on the homepage.</p>
    <h2 className="HeadingLeft">What was that symbol when the page loaded?</h2>
    <p>It’s the Greek letter phi (φ).</p>
    <h2 className="HeadingLeft">What’s new?</h2>
    <p>Check the <Link to="/changelog">changelog</Link> or go straight to the <Link to="/realchangelog">commits</Link>.</p>
  </main>
}
