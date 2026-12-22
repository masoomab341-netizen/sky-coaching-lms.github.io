import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import EmptyState from '../components/ui/EmptyState';

export default function NotFound() {
  return (
    <div className="card">
      <EmptyState
        icon={Compass}
        title="Page not found"
        message="The page you are looking for doesn’t exist or the record was deleted."
        action={
          <Link to="/dashboard" className="rounded-full bg-gradient-to-br from-brand-500 to-brand-400 px-5 py-2 text-sm font-semibold text-brand-950 hover:brightness-105">
            Back to dashboard
          </Link>
        }
      />
    </div>
  );
}
