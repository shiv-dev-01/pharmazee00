import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { PlusCircle, FileText, Tag, ArrowRight, Sparkles } from "lucide-react";

const quickActions = [
  {
    title: "Create Order",
    description: "Create a new customer order",
    icon: PlusCircle,
    path: "/orders/new",
    color: "primary",
    gradient: "from-primary-500 to-primary-600",
  },
  {
    title: "Create Coupon",
    description: "Generate discount coupons",
    icon: Tag,
    path: "/coupons/new",
    color: "secondary",
    gradient: "from-green-500 to-green-600",
  },
  {
    title: "Order List",
    description: "View and manage all orders",
    icon: FileText,
    path: "/orders",
    color: "blue",
    gradient: "from-blue-500 to-blue-600",
  },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const getGreeting = () => {
    // Get current time in EST timezone
    const estTime = new Date().toLocaleString("en-US", {
      timeZone: "America/New_York",
      hour: "numeric",
      hour12: false,
    });
    const hour = parseInt(estTime);

    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Welcome Section */}
      <div className="mb-8 sm:mb-12">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-600 via-primary-700 to-secondary-600 p-6 sm:p-8 lg:p-10 shadow-xl">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              <Sparkles className="h-8 w-8 text-yellow-300" />
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white">
                {getGreeting()}, {user?.name || "User"}!
              </h1>
            </div>
            <p className="text-base sm:text-lg text-primary-100 max-w-2xl">
              Welcome to your Agent Dashboard. Quick access to your most
              important tasks is just a click away.
            </p>
          </div>
          {/* Decorative Elements */}
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-32 w-32 rounded-full bg-white opacity-10 blur-2xl"></div>
          <div className="absolute bottom-0 left-1/2 -mb-8 h-40 w-40 rounded-full bg-white opacity-5 blur-3xl"></div>
        </div>
      </div>

      {/* Quick Actions Section */}
      <div className="mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
          Quick Actions
        </h2>
        <p className="text-gray-600 text-sm sm:text-base">
          Choose an action to get started
        </p>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {quickActions.map((action) => (
          <button
            key={action.path}
            onClick={() => navigate(action.path)}
            className="group relative bg-white rounded-xl sm:rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border-2 border-transparent hover:border-primary-200 p-6 sm:p-8 text-left"
          >
            {/* Background Gradient on Hover */}
            <div className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-5 transition-opacity duration-300 from-primary-500 to-secondary-500"></div>

            {/* Content */}
            <div className="relative z-10">
              {/* Icon */}
              <div
                className={`inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-gradient-to-br ${action.gradient} shadow-lg mb-4 sm:mb-6 group-hover:scale-110 transition-transform duration-300`}
              >
                <action.icon className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
              </div>

              {/* Title */}
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors">
                {action.title}
              </h3>

              {/* Description */}
              <p className="text-sm sm:text-base text-gray-600 mb-4">
                {action.description}
              </p>

              {/* Arrow */}
              <div className="flex items-center text-primary-600 font-medium text-sm sm:text-base group-hover:translate-x-2 transition-transform duration-300">
                <span>Get Started</span>
                <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
              </div>
            </div>

            {/* Decorative Corner */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-primary-100 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-bl-full"></div>
          </button>
        ))}
      </div>

      {/* Additional Info Section */}
      {/* <div className="mt-8 sm:mt-12 p-4 sm:p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
          <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-blue-500 flex items-center justify-center">
            <FileText className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1">
              Need Help?
            </h3>
            <p className="text-sm sm:text-base text-gray-600">
              If you need assistance or have any questions, please contact your
              administrator or check the documentation.
            </p>
          </div>
        </div>
      </div> */}
    </div>
  );
}
