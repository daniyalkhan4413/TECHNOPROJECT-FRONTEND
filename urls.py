from django.urls import path
from BrokerSide import views
from django.urls import path
from rest_framework_simplejwt.views import (

    TokenRefreshView
)
from .views import MyTokenObtainPairView, MarkDeliveredView, MarkInTransitView, MarkArrivedView, DriverActiveLoadsView, \
    UploadLoadImages, DeleteLoadImageView

urlpatterns = [

    path('login',views.user_login,name='LoginPage'),
    path('logout',views.logout_view,name='logoutuser'),
    path('location',views.ShowLocation , name='ShowLocation'),
    path('createload',views.create_load,name='createload'),
    path('Loadlist',views.loadslistpage,name='loadlist'),
    path("load_detail/<int:pk>/", views.load_detail, name="load_detail"),
    path('load/<int:pk>/delete/', views.delete_load, name='delete_load'),
    path('drivers/create/', views.create_driver, name='create_driver'),
    path('assign-driver/<int:load_id>/', views.assign_driver, name='assign_driver'),
    path('driver/<int:driver_id>/', views.driver_profile_view, name='driver_profile'),
    path('Driverlist',views.driver_list_view,name='DriverList'),
    path("load/<int:load_id>/update-status/", views.update_load_status, name="update_load_status"),
    path('load-image/<int:image_id>/delete/', views.delete_load_image, name='delete_load_image'),

]



urlpatterns += [
    path('api/token/', MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/postgeolocation/',views.GetGeolocation, name = 'PostGeo'),
    path('api/driver/profile/', views.ProfileView.as_view(), name='driver-profile'),
    path('api/driver/loads/', views.DriverLoadsView.as_view(), name='get_driver_loads'),
    path('api/driver/active-loads/', DriverActiveLoadsView.as_view(), name='driver-active-loads'),
    path('api/getloaddetail', views.LoadDetailView.as_view(), name='load-detail'),
    path('api/starttracking',views.StartTracking.as_view(), name='start-tracking'),
    path('api/send-location-stamps', views.BackgroundLocationTask.as_view()),
    path('api/driver/delivered-loads/', views.DeliveredLoadsView.as_view(), name='delivered-loads'),
    path('api/mark-arrived', MarkArrivedView.as_view(), name='mark-arrived'),
    path('api/mark-intransit', MarkInTransitView.as_view(), name='mark-intransit'),
    path('api/mark-delivered', MarkDeliveredView.as_view(), name='mark-delivered'),
    path('api/mark-final-delivered', views.MarkFinalDeliveredView.as_view(), name='mark-final-delivered'),
    path('api/loads/upload-images/', UploadLoadImages.as_view(), name='upload-load-images'),
    path('load-images/<int:image_id>/delete/', DeleteLoadImageView.as_view(), name='deleteload_image'),
    path('shipper/login', views.shipper_login, name='shipper_login'),
    path('shipper/register', views.shipper_register, name='shipper_register'),
    path('shipper/', views.shipper_dashboard, name='shipper_dashboard'),
    path('shipper/loads/new/', views.shipper_create_load, name='shipper_create_load'),
    path('shipper/loads/<int:load_id>/', views.shipper_load_detail, name='shipper_load_detail'),
    path('shipper/bids/<int:bid_id>/accept/', views.shipper_accept_bid, name='shipper_accept_bid'),
]
