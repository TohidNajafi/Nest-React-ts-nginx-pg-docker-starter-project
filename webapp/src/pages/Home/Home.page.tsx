import { Link } from "react-router-dom";

export function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Welcome Home
        </h1>
        <p className="text-gray-600 mb-6">
          This is a public page with Tailwind CSS styling.
        </p>
        <div className="space-y-3">
          <Link
            to="/login"
            className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition duration-200"
          >
            Login
          </Link>
          <Link
            to="/profile"
            className="block w-full text-center bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition duration-200"
          >
            View Profile
          </Link>
        </div>
      </div>
    </div>
  );
}