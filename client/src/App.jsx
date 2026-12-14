import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import TaskList from './pages/TaskList.jsx'
import CreateTask from './pages/CreateTask.jsx'
import TaskDetail from './pages/TaskDetail.jsx'
import EditTask from './pages/EditTask.jsx'
import NotFound from './pages/NotFound.jsx'

// All pages share the Layout (sidebar + main area).
function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="tasks" element={<TaskList />} />
        <Route path="tasks/new" element={<CreateTask />} />
        <Route path="tasks/:id" element={<TaskDetail />} />
        <Route path="tasks/:id/edit" element={<EditTask />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
