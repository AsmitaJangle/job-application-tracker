
import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import './index.css';

function App() {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [status, setStatus] = useState('Applied');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [editingId, setEditingId] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);

  // Load saved applications
  const [applications, setApplications] = useState(() => {
    const savedApplications = localStorage.getItem('applications');
    return savedApplications ? JSON.parse(savedApplications) : [];
  });

  // Save applications
  useEffect(() => {
    localStorage.setItem('applications', JSON.stringify(applications));
  }, [applications]);

  // Search, filter, and sort applications
  const filteredApplications = applications
    .filter((app) => {
      const matchesSearch = `${app.company} ${app.role}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      const matchesStatus =
        filterStatus === 'All' || app.status === filterStatus;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  // Export applications to CSV
  function handleExport() {
    const headers = [
      'Company',
      'Job Role',
      'Date',
      'Follow-up Date',
      'Status',
    ];

    const rows = applications.map((app) => [
      app.company,
      app.role,
      app.date,
      app.followUpDate || '',
      app.status,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'job-applications.csv';
    link.click();

    URL.revokeObjectURL(url);
  }

  // Import applications from CSV
  function handleImport(event) {
    const file = event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target.result.replace(/^\uFEFF/, '');
        const lines = text.trim().split(/\r?\n/);

        if (lines.length < 2) {
          alert('The CSV file has no application records.');
          return;
        }

        function parseCSVRow(line) {
          const values = [];
          let value = '';
          let insideQuotes = false;

          for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
              if (insideQuotes && line[i + 1] === '"') {
                value += '"';
                i++;
              } else {
                insideQuotes = !insideQuotes;
              }
            } else if (char === ',' && !insideQuotes) {
              values.push(value);
              value = '';
            } else {
              value += char;
            }
          }

          values.push(value);
          return values;
        }

        const importedApplications = lines
          .slice(1)
          .filter((line) => line.trim() !== '')
          .map((line) => {
            const values = parseCSVRow(line);

            const [company, role, date] = values;
            const hasFollowUpDate = values.length >= 5;

            const followUpDate = hasFollowUpDate
              ? values[3]
              : '';

            const status = hasFollowUpDate
              ? values[4]
              : values[3];

            return {
              id: Date.now() + Math.random(),
              company: company?.trim() || '',
              role: role?.trim() || '',
              date: date?.trim() || '',
              followUpDate: followUpDate?.trim() || '',
              status: status?.trim() || 'Applied',
            };
          })
          .filter(
            (app) =>
              app.company &&
              app.role &&
              app.date &&
              ['Applied', 'Interview', 'Rejected', 'Offer'].includes(
                app.status
              )
          );

        if (importedApplications.length === 0) {
          alert('No valid applications found in the CSV file.');
          return;
        }

        setApplications((previous) => [
          ...previous,
          ...importedApplications,
        ]);

        alert(
          `${importedApplications.length} applications imported successfully!`
        );
      } catch (error) {
        alert('Unable to import this CSV file.');
      }
    };

    reader.onerror = () => {
      alert('Error reading the CSV file.');
    };

    reader.readAsText(file);
    event.target.value = '';
  }

  // Add application
  function handleSubmit(event) {
    event.preventDefault();

    const newApplication = {
      id: Date.now(),
      company,
      role,
      date,
      followUpDate,
      status,
    };

    setApplications([...applications, newApplication]);
    clearForm();
  }

  // Delete application
  function handleDelete(id) {
    setApplications(applications.filter((app) => app.id !== id));

    if (editingId === id) {
      clearForm();
    }

    if (selectedApplication?.id === id) {
      setSelectedApplication(null);
    }
  }

  // Change status
  function handleStatusChange(id, newStatus) {
    setApplications((previous) =>
      previous.map((app) =>
        app.id === id ? { ...app, status: newStatus } : app
      )
    );

    setSelectedApplication((previous) =>
      previous?.id === id
        ? { ...previous, status: newStatus }
        : previous
    );
  }

  // Edit application
  function handleEdit(app) {
    setEditingId(app.id);
    setCompany(app.company);
    setRole(app.role);
    setDate(app.date);
    setFollowUpDate(app.followUpDate || '');
    setStatus(app.status);
  }

  // Update application
  function handleUpdate(event) {
    event.preventDefault();

    const updatedApplication = {
      id: editingId,
      company,
      role,
      date,
      followUpDate,
      status,
    };

    setApplications((previous) =>
      previous.map((app) =>
        app.id === editingId ? updatedApplication : app
      )
    );

    setSelectedApplication((previous) =>
      previous?.id === editingId ? updatedApplication : previous
    );

    clearForm();
  }

  // Clear form
  function clearForm() {
    setCompany('');
    setRole('');
    setDate('');
    setFollowUpDate('');
    setStatus('Applied');
    setEditingId(null);
  }

  // Dashboard statistics
  const total = applications.length;

  const interviews = applications.filter(
    (app) => app.status === 'Interview'
  ).length;

  const offers = applications.filter(
    (app) => app.status === 'Offer'
  ).length;

  const rejected = applications.filter(
    (app) => app.status === 'Rejected'
  ).length;

  // Calculate success rate
  const successRate =
    total === 0 ? 0 : Math.round((offers / total) * 100);

  // Today's date
  const today = new Date().toLocaleDateString('en-CA');

  // Upcoming follow-ups
  const upcomingFollowUps = applications
    .filter(
      (app) =>
        app.followUpDate &&
        app.followUpDate >= today &&
        app.status !== 'Rejected' &&
        app.status !== 'Offer'
    )
    .sort(
      (a, b) =>
        new Date(a.followUpDate) - new Date(b.followUpDate)
    );

  // Overdue follow-ups
  const overdueFollowUps = applications
    .filter(
      (app) =>
        app.followUpDate &&
        app.followUpDate < today &&
        app.status !== 'Rejected' &&
        app.status !== 'Offer'
    )
    .sort(
      (a, b) =>
        new Date(a.followUpDate) - new Date(b.followUpDate)
    );

  // Chart data
  const chartData = [
    {
      name: 'Applied',
      count: applications.filter((app) => app.status === 'Applied').length,
    },
    { name: 'Interview', count: interviews },
    { name: 'Rejected', count: rejected },
    { name: 'Offer', count: offers },
  ];

  return (
    <div className="dashboard">
      {/* Navigation Bar */}
      <header className="top-navbar">
        <div className="brand">
          <span className="brand-icon">JT</span>
          <h1>JobTracker</h1>
        </div>

        <nav className="nav-links">
          <a href="#dashboard">Dashboard</a>
          <a href="#applications">My Applications</a>
        </nav>
      </header>

      <p className="subtitle">
        Manage and track all your job applications.
      </p>

      {/* Dashboard */}
      <h2 id="dashboard">Dashboard</h2>

      <div className="stats">
        <div className="card">
          <h3>Total Applications</h3>
          <p>{total}</p>
        </div>

        <div className="card">
          <h3>Interviews</h3>
          <p>{interviews}</p>
        </div>

        <div className="card">
          <h3>Offers</h3>
          <p>{offers}</p>
        </div>

        <div className="card">
          <h3>Rejected</h3>
          <p>{rejected}</p>
        </div>

        <div className="card">
          <h3>Success Rate</h3>
          <p>{successRate}%</p>
        </div>
      </div>

      {/* Overdue Follow-ups */}
      <h2>Overdue Follow-ups</h2>

      <div className="table-container">
        {overdueFollowUps.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Job Role</th>
                <th>Follow-up Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {overdueFollowUps.map((app) => (
                <tr key={app.id}>
                  <td>{app.company}</td>
                  <td>{app.role}</td>
                  <td className="overdue-date">{app.followUpDate}</td>
                  <td>{app.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="empty-message">
            No overdue follow-ups.
          </p>
        )}
      </div>

      {/* Upcoming Follow-ups */}
      <h2>Upcoming Follow-ups</h2>

      <div className="table-container">
        {upcomingFollowUps.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Job Role</th>
                <th>Follow-up Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {upcomingFollowUps.map((app) => (
                <tr key={app.id}>
                  <td>{app.company}</td>
                  <td>{app.role}</td>
                  <td>{app.followUpDate}</td>
                  <td>{app.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="empty-message">
            No upcoming follow-ups. Add a follow-up date to an application.
          </p>
        )}
      </div>

      {/* Application Statistics */}
      <h2>Application Statistics</h2>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar
              dataKey="count"
              fill="#3b82f6"
              barSize={45}
              radius={[8, 8, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Add or Edit Application */}
      <h2>
        {editingId ? 'Edit Application' : 'Add New Application'}
      </h2>

      <form onSubmit={editingId ? handleUpdate : handleSubmit}>
        <label>Company Name</label>
        <input
          type="text"
          placeholder="Enter company name"
          value={company}
          onChange={(event) => setCompany(event.target.value)}
          required
        />

        <label>Job Role</label>
        <input
          type="text"
          placeholder="Enter job role"
          value={role}
          onChange={(event) => setRole(event.target.value)}
          required
        />

        <label>Application Date</label>
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          required
        />

        <label>Follow-up Date (Optional)</label>
        <input
          type="date"
          value={followUpDate}
          onChange={(event) => setFollowUpDate(event.target.value)}
        />
        <label>Application Notes (Optional)</label>
        <textarea
          placeholder="Enter interview details, HR information, reminders..."
         value={notes}
         onChange={(event) => setNotes(event.target.value)}
         rows="4"
         />

        <label>Status</label>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option>Applied</option>
          <option>Interview</option>
          <option>Rejected</option>
          <option>Offer</option>
        </select>

        <button type="submit" className="add-button">
          {editingId ? 'Update Application' : 'Save Application'}
        </button>

        {editingId && (
          <button type="button" onClick={clearForm}>
            Cancel Edit
          </button>
        )}
      </form>

      {/* My Applications */}
      <h2 id="applications" className="applications-heading">
        My Applications
      </h2>

      {/* View Application Details */}
      {selectedApplication && (
        <div className="details-card">
          <div className="details-header">
            <h2>Application Details</h2>

            <button
              type="button"
              className="close-details"
              onClick={() => setSelectedApplication(null)}
            >
              Close
            </button>
          </div>

          <div className="details-content">
            <p>
              <strong>Company Name:</strong>{' '}
              {selectedApplication.company}
            </p>

            <p>
              <strong>Job Role:</strong>{' '}
              {selectedApplication.role}
            </p>

            <p>
              <strong>Application Date:</strong>{' '}
              {selectedApplication.date}
            </p>

            <p>
              <strong>Follow-up Date:</strong>{' '}
              {selectedApplication.followUpDate || 'Not scheduled'}
            </p>

            <p>
              <strong>Status:</strong>{' '}
              {selectedApplication.status}
            </p>
          </div>
        </div>
      )}

      <div className="table-container">
        <div className="application-controls">
          <div className="csv-actions">
            <button
              type="button"
              className="export-button"
              onClick={handleExport}
            >
              Export CSV
            </button>

            <label htmlFor="import-csv" className="import-button">
              Import CSV
            </label>

            <input
              id="import-csv"
              className="import-input"
              type="file"
              accept=".csv,text/csv"
              onChange={handleImport}
            />
          </div>

          <div className="application-filters">
            <input
              type="text"
              placeholder="Search by company or job role"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            <select
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="All">All Applications</option>
              <option value="Applied">Applied</option>
              <option value="Interview">Interview</option>
              <option value="Rejected">Rejected</option>
              <option value="Offer">Offer</option>
            </select>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Company</th>
              <th>Job Role</th>
              <th>Application Date</th>
              <th>Follow-up Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredApplications.map((app) => (
              <tr key={app.id}>
                <td>{app.company}</td>
                <td>{app.role}</td>
                <td>{app.date}</td>
                <td>{app.followUpDate || '—'}</td>

                <td>
                  <select
                    className={`status-select ${app.status.toLowerCase()}`}
                    value={app.status}
                    onChange={(event) =>
                      handleStatusChange(app.id, event.target.value)
                    }
                  >
                    <option>Applied</option>
                    <option>Interview</option>
                    <option>Rejected</option>
                    <option>Offer</option>
                  </select>
                </td>

                <td>
                  <button
                    type="button"
                    onClick={() => setSelectedApplication(app)}
                  >
                    View
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEdit(app)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(app.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredApplications.length === 0 && (
          <p className="empty-message">
            {applications.length === 0
              ? 'No applications added yet.'
              : 'No matching applications found.'}
          </p>
        )}
      </div>
    </div>
  );
}

export default App;
