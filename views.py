import requests
from django.contrib import messages
from django.core.mail import send_mail
from django.conf import settings
from rest_framework.parsers import MultiPartParser, FormParser

from django.shortcuts import render, redirect, get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.decorators import api_view
from .models import User, Geolocation, DriverProfile, LoadImage, ShipperProfile, Bid
from rest_framework.response import Response
from rest_framework import status
from .models import Load
from rest_framework.views import APIView
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required

import random
import string

from .serializers import DriverSerializer, LoadSerializer




from functools import wraps
from django.http import HttpResponseForbidden

def shipper_required(view_func):
    @wraps(view_func)
    def _wrapped_view(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return redirect('LoginPage')
        if request.user.role != 'customer':
            return HttpResponseForbidden("You are not allowed to access this page.")
        return view_func(request, *args, **kwargs)
    return _wrapped_view







def send_email_with_credentials(user, password):
    subject = 'Your Driver Account Login Credentials'

    # Plain text fallback
    message = f"""
Hi {user.name},

Your driver account has been successfully created.

Login Email: {user.email}
Password: {password}

Please change your password after logging in for the first time.

Thank you,
VINMOVE AUTO TRANSPORT
"""

    # HTML version
    html_message = f"""
    <html>
    <body style="font-family: Arial, sans-serif; color: #333;">
        <h2 style="color: #2c3e50;">Welcome to VINMOVE AUTO TRANSPORT</h2>
        <p>Hi <strong>{user.email}</strong>,</p>

        <p>Your driver account has been successfully created.</p>

        <table style="margin-top: 10px; margin-bottom: 20px;">
            <tr>
                <td><strong>Login Email:</strong></td>
                <td>{user.email}</td>
            </tr>
            <tr>
                <td><strong>Password:</strong></td>
                <td>{password}</td>
            </tr>
        </table>


        <p>Thank you,<br><strong>VINMOVE AUTO TRANSPORT</strong></p>
    </body>
    </html>
    """

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
            html_message=html_message
        )
    except Exception as e:
        print("Email sending failed:", str(e))


def shipper_register(request):
    """
    Public registration page for shippers (role = customer).
    """
    if request.user.is_authenticated and request.user.role == 'customer':
        return redirect('shipper_dashboard')

    if request.method == 'POST':
        name = request.POST.get('name')
        email = request.POST.get('email')
        phone = request.POST.get('phone')
        password = request.POST.get('password')
        confirm_password = request.POST.get('confirm_password')

        if not all([name, email, phone, password, confirm_password]):
            messages.error(request, "All fields are required.")
            return redirect('shipper_register')

        if password != confirm_password:
            messages.error(request, "Passwords do not match.")
            return redirect('shipper_register')

        if User.objects.filter(email=email).exists():
            messages.error(request, "A user with this email already exists.")
            return redirect('shipper_register')

        try:
            user = User.objects.create_user(
                email=email,
                password=password,
                name=name,
                role='customer',
            )
            ShipperProfile.objects.create(
                user=user,
                company_name=name,
                phone_number=phone,
            )
            messages.success(request, "Account created successfully. Please sign in.")
            return redirect('shipper_login')
        except Exception as e:
            messages.error(request, f"Error creating account: {str(e)}")
            return redirect('shipper_register')

    return render(request, 'BrokerSide/ShipperRegister.html')


def shipper_login(request):
    """
    Separate login page for shippers (web only).
    Drivers are still required to use the mobile app login.
    """
    if request.user.is_authenticated:
        if request.user.role == 'customer':
            return redirect('shipper_dashboard')
        if request.user.role == 'driver':
            messages.info(request, "Drivers must log in via the mobile app.")
            return redirect('LoginPage')
        return redirect('loadlist')

    if request.method == 'POST':
        email = request.POST.get('email')
        password = request.POST.get('password')

        user = authenticate(request, email=email, password=password)

        if user:
            if user.role == 'driver':
                messages.error(request, "Drivers must log in via the mobile app.")
                return redirect('shipper_login')
            if user.role != 'customer':
                messages.error(request, "This login is only for shippers.")
                return redirect('shipper_login')

            login(request, user)
            return redirect('shipper_dashboard')

        messages.error(request, "Invalid email or password.")
        return redirect('shipper_login')

    return render(request, 'BrokerSide/ShipperLogin.html')


def user_login(request):
    if request.user.is_authenticated:
        if request.user.role == 'driver':
            messages.info(request, "Drivers must log in via the mobile app.")
            return redirect('DriverAppHome')  # Change to driver app landing page if applicable
        return redirect('loadlist')  # Default landing for logged-in users

    if request.method == 'POST':
        email = request.POST.get('email')
        password = request.POST.get('password')

        user = authenticate(request, email=email, password=password)

        if user:
            if user.role == 'driver':
                messages.error(request, "Drivers must log in via the mobile app.")
                return redirect('LoginPage')
            login(request, user)
            return redirect('loadlist')  # Or wherever you want to land
        else:
            messages.error(request, "Invalid email or password.")
            return redirect('LoginPage')

    return render(request, 'BrokerSide/LoginScreen.html')



@login_required
def logout_view(request):
    logout(request)
    messages.success(request, "You have been logged out successfully.")
    return redirect('LoginPage')



@login_required
def update_load_status(request, load_id):
    load = get_object_or_404(Load, id=load_id)

    if request.method == "POST":
        new_status = request.POST.get("status")

        if new_status in dict(Load.STATUS_CHOICES).keys():
            load.status = new_status
            load.save()

            # Add a success message
            messages.success(request, "Status updated successfully!")

    return redirect("load_detail", pk=load.id)













class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['name'] = user.username
        token['created'] = user.is_superuser


        return token


class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class =  MyTokenObtainPairSerializer




@api_view(['POST'])
def GetGeolocation(request):


    lattitude = request.data.get('latitude')
    longitude = request.data.get('longitude')

    Geolocation.objects.create(
        lattitude=lattitude,
        longitude=longitude,


    )

    message = {'message' : 'success'}


    return Response(message, status=status.HTTP_200_OK)





def ShowLocation(request):


    location = Geolocation.objects.get(id=13)


    context = {"latitude": location.lattitude,
        "longitude": location.longitude}


    return render(request,template_name='BrokerSide/Map.html',context=context)







def create_load(request):
    if request.method == "POST":
        pickup_city = request.POST.get("pickup_city")
        pickup_lat = request.POST.get("pickup_lat")
        pickup_lng = request.POST.get("pickup_lng")
        dropoff_city = request.POST.get("dropoff_city")
        dropoff_lat = request.POST.get("dropoff_lat")
        dropoff_lng = request.POST.get("dropoff_lng")
        distance = request.POST.get('distance_miles')
        pickup_date = request.POST.get("pickup_date")
        dropoff_date = request.POST.get("dropoff_date")
        load_number = request.POST.get("load_number")

        print("Distance:", distance)

        Load.objects.create(
            pickup_city=pickup_city,
            pickup_lat=pickup_lat,
            pickup_lng=pickup_lng,
            dropoff_city=dropoff_city,
            dropoff_lat=dropoff_lat,
            dropoff_lng=dropoff_lng,
            milage=distance,
            pickup_date=pickup_date,
            dropoff_date=dropoff_date,
            load_number=load_number,
        )
        return redirect("loadlist")  # or another success view

    return render(request, template_name='BrokerSide/Createload.html')


@login_required(login_url='/login')
def loadslistpage(request):


    load = Load.objects.all().order_by('-created_at')
    context = { 'loads': load}
    return render(request,template_name='BrokerSide/LoadList.html' ,context=context)



def reverse_geocode_google(lat, lng):
    api_key = 'AIzaSyClxx62gjuUtX7YJvg8UYSU4x2qheCYOP8'
    url = f"https://maps.googleapis.com/maps/api/geocode/json?latlng={lat},{lng}&key={api_key}"
    response = requests.get(url)
    if response.status_code == 200:
        results = response.json().get('results')
        if results:
            address_components = results[0].get('address_components', [])
            city = None
            state = None

            for component in address_components:
                types = component.get('types', [])
                if 'locality' in types:
                    city = component.get('long_name')
                if 'administrative_area_level_1' in types:
                    state = component.get('short_name')  # e.g. CA, NY

            if city and state:
                return f"{city}, {state}"
            elif city:
                return city
            elif state:
                return state

    return None




@login_required(login_url='/login')
def load_detail(request, pk):
    load = get_object_or_404(Load, id=pk)
    status_list = Load.STATUS_CHOICES

    markers_qs = Geolocation.objects.filter(load=load).order_by("created_at")

    markers = [
        {
            'lat': float(m.lattitude),
            'lng': float(m.longitude),
            'timestamp': m.created_at.isoformat(),  # << FIXED HERE
        }
        for m in markers_qs
    ]

    return render(
        request,
        'BrokerSide/LoadDetails.html',
        {
            'load': load,
            'markers': markers,        # JS-safe list
            'geomarks': markers_qs,    # full model objects
            'status_list': status_list,
        }
    )





@login_required(login_url='/login')
def delete_load(request, pk):
    load = get_object_or_404(Load, pk=pk)

    if request.method == "POST":
        load.delete()
        messages.success(request, "Load deleted successfully.")
        return redirect('loadlist')  # Change to the name of your load list view

    return render(request, 'BrokerSide/ConfirmDelete.html', {'load': load})


def generate_random_password(length=8):
    characters = string.ascii_letters + string.digits
    return ''.join(random.choice(characters) for i in range(length))


@login_required(login_url='/login')
def create_driver(request):
    if request.method == 'POST':
        name = request.POST.get('name')              # <-- capture name
        email = request.POST.get('email')
        phone_number = request.POST.get('phone_number')

        if not name or not email or not phone_number:
            messages.error(request, "Name, email, and phone number are required.")
            return redirect('create_driver')

        if User.objects.filter(email=email).exists():
            messages.error(request, "A user with this email already exists.")
            return redirect('create_driver')

        # Generate a random password
        password = generate_random_password()

        try:
            user = User.objects.create_user(
                username=email,   # still required if AbstractUser base keeps username
                email=email,
                password=password
            )
            user.role = 'driver'
            user.name = name      # <-- save the driver's name
            user.save()

            driver = DriverProfile(
                user=user,
                phone_number=phone_number,
                email=email
            )
            driver.save()

            send_email_with_credentials(user, password)

            messages.success(
                request,
                f'Driver created successfully. Login: {email}, Password: {password}'
            )
            return redirect('loadlist')
        except Exception as e:
            messages.error(request, f"Error: {str(e)}")
            return redirect('create_driver')

    return render(request, 'BrokerSide/CreateDriver.html')

@login_required(login_url='/login')
def driver_list_view(request):
    drivers = DriverProfile.objects.select_related('user').all()
    return render(request, 'BrokerSide/DriverList.html', {'drivers': drivers})


@login_required(login_url='/login')
def assign_driver(request, load_id):
    load = get_object_or_404(Load, id=load_id)

    if request.method == 'POST':
        driver_id = request.POST.get('driver_id')
        if not driver_id:
            messages.error(request, "Please select a driver.")
            return redirect('assign_driver', load_id=load_id)

        try:
            driver = DriverProfile.objects.get(id=driver_id)
            load.assigned_driver = driver
            load.save()
            messages.success(request, f'Driver {driver.user.email} assigned to load successfully.')
            return redirect('loadlist')
        except DriverProfile.DoesNotExist:
            messages.error(request, "Selected driver does not exist.")
        except Exception as e:
            messages.error(request, f"Error assigning driver: {str(e)}")

    drivers = DriverProfile.objects.all()
    return render(request, 'BrokerSide/AssignDriver.html', {'load': load, 'drivers': drivers})



@login_required(login_url='/login')
def driver_profile_view(request, driver_id):
    driver = get_object_or_404(DriverProfile, id=driver_id)
    return render(request, 'BrokerSide/DriverProfile.html', {'driver': driver})





    return render(request, 'BrokerSide/AdminDriverView.html', context)



class ProfileView(APIView):
    permission_classes = [IsAuthenticated]  # Ensure the user is authenticated

    def get(self, request):
        try:
            # Get the driver instance associated with the currently authenticated user
            driver = DriverProfile.objects.get(user=request.user)  # Assuming Driver model has a ForeignKey to User
            serializer = DriverSerializer(driver)  # Use serializer to convert the object to JSON
            return Response(serializer.data, status=status.HTTP_200_OK)
        except DriverProfile.DoesNotExist:
            return Response(
                {"detail": "Driver not found."}, status=status.HTTP_404_NOT_FOUND
            )


class DriverLoadsView(APIView):
    permission_classes = [IsAuthenticated]  # Ensure the user is authenticated

    def get(self, request):
        try:
            # Get the driver instance associated with the currently authenticated user
            driver = DriverProfile.objects.get(
                user=request.user)  # Assuming DriverProfile model has a ForeignKey to User

            # Get the loads assigned to the driver
            driver_loads = Load.objects.filter(assigned_driver=driver)

            # If no loads are found
            if not driver_loads.exists():
                return Response({"detail": "No loads found for this driver."}, status=status.HTTP_404_NOT_FOUND)

            # Serialize the loads using LoadSerializer
            serializer = LoadSerializer(driver_loads, many=True)

            # Return the serialized data
            return Response(serializer.data, status=status.HTTP_200_OK)

        except DriverProfile.DoesNotExist:
            return Response(
                {"detail": "Driver profile not found."}, status=status.HTTP_404_NOT_FOUND
            )




class LoadDetailView(APIView):
    permission_classes = [IsAuthenticated]  # Ensure the user is authenticated

    def get(self, request):
        load_id = request.query_params.get('loadId', None)

        if not load_id:
            return Response({"detail": "loadId is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            load = Load.objects.get(id=load_id)

            serializer = LoadSerializer(load)

            # Return the serialized data of the load
            return Response(serializer.data, status=status.HTTP_200_OK)

        except Load.DoesNotExist:
            # If the load does not exist, return an error response
            return Response(
                {"detail": "Load not found."}, status=status.HTTP_404_NOT_FOUND
            )




class StartTracking(APIView):
    permission_classes = [IsAuthenticated]  # Ensure the user is authenticated

    def get(self, request):
        load_id = request.query_params.get('loadId', None)

        if not load_id:
            return Response({"detail": "loadId is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            load = Load.objects.get(id=load_id)

            if load.is_tracking_accepted:
                return Response({"detail": "Tracking has already been started for this load."}, status=status.HTTP_400_BAD_REQUEST)

            load.is_tracking_accepted = True
            load.save()

            return Response({"detail": "Tracking started successfully."}, status=status.HTTP_200_OK)

        except Load.DoesNotExist:
            return Response(
                {"detail": "Load not found."}, status=status.HTTP_404_NOT_FOUND
            )








class BackgroundLocationTask(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        latitude = request.data.get("latitude")
        longitude = request.data.get("longitude")

        if latitude is None or longitude is None:
            return Response(
                {"error": "Latitude and longitude are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        active_loads = Load.objects.filter(
            assigned_driver__user=request.user,
            status__in=['assigned', 'tracking_started', 'in_transit']
        )

        if not active_loads.exists():
            return Response(
                {"error": "No active loads found for this user."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Get address once per request, not for each load
        address = reverse_geocode_google(latitude, longitude)

        for load in active_loads:
            Geolocation.objects.create(
                load=load,
                lattitude=latitude,
                longitude=longitude,
                address=address
            )

        return Response(
            {"message": f"Location saved for {active_loads.count()} load(s)."},
            status=status.HTTP_200_OK,
        )

class DeliveredLoadsView(APIView):
    permission_classes = [IsAuthenticated]  # Ensure the user is authenticated

    def get(self, request):
        try:
            driver = DriverProfile.objects.get(user=request.user)  # Assuming DriverProfile has a ForeignKey to User

            # Get the loads assigned to the driver where the status is 'delivered'
            delivered_loads = Load.objects.filter(assigned_driver=driver, status='delivered')

            # If no delivered loads are found
            if not delivered_loads.exists():
                return Response({"detail": "No delivered loads found for this driver."}, status=status.HTTP_404_NOT_FOUND)

            # Serialize the delivered loads using LoadSerializer
            serializer = LoadSerializer(delivered_loads, many=True)

            # Return the serialized data
            return Response(serializer.data, status=status.HTTP_200_OK)

        except DriverProfile.DoesNotExist:
            return Response(
                {"detail": "Driver profile not found."}, status=status.HTTP_404_NOT_FOUND
            )


class MarkArrivedView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        load_id = request.data.get("loadId")

        if not load_id:
            return Response({"detail": "loadId is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            load = Load.objects.get(id=load_id)
            load.status = "arrived_at_pickup"
            load.save()

            return Response({"detail": "Marked as arrived at pickup.", "status": load.status},
                            status=status.HTTP_200_OK)

        except Load.DoesNotExist:
            return Response({"detail": "Load not found."}, status=status.HTTP_404_NOT_FOUND)


# -------------------------------
# API: Mark In Transit
# -------------------------------
class MarkInTransitView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        load_id = request.data.get("loadId")

        if not load_id:
            return Response({"detail": "loadId is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            load = Load.objects.get(id=load_id)
            load.status = "in_transit"
            load.save()

            return Response({"detail": "Marked as in transit.", "status": load.status},
                            status=status.HTTP_200_OK)

        except Load.DoesNotExist:
            return Response({"detail": "Load not found."}, status=status.HTTP_404_NOT_FOUND)


# -------------------------------
# API: Mark Delivered
# -------------------------------
class MarkDeliveredView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        load_id = request.data.get("loadId")

        if not load_id:
            return Response({"detail": "loadId is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            load = Load.objects.get(id=load_id)
            load.status = "arrived_at_delivery"
            load.save()

            return Response({"detail": "Marked as delivered.", "status": load.status},
                            status=status.HTTP_200_OK)

        except Load.DoesNotExist:
            return Response({"detail": "Load not found."}, status=status.HTTP_404_NOT_FOUND)


class MarkFinalDeliveredView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        load_id = request.data.get("loadId")

        if not load_id:
            return Response({"detail": "loadId is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            load = Load.objects.get(id=load_id)
            load.status = "delivered"
            load.save()

            return Response({"detail": "Marked as fully delivered.", "status": load.status},
                            status=status.HTTP_200_OK)

        except Load.DoesNotExist:
            return Response({"detail": "Load not found."}, status=status.HTTP_404_NOT_FOUND)




class DriverActiveLoadsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            # Get the driver profile for the authenticated user
            driver = DriverProfile.objects.get(user=request.user)

            # Define which statuses count as "active"
            active_statuses = [
                'assigned',
                'tracking_started',
                'arrived_at_pickup',
                'in_transit',
                'arrived_at_delivery',
            ]

            # Filter loads for this driver that are still active
            active_loads = Load.objects.filter(
                assigned_driver=driver,
                status__in=active_statuses,
                is_tracking_accepted=True  # optional: only if driver accepted tracking
            )

            if not active_loads.exists():
                return Response(
                    {"hasActiveLoads": False, "loads": []},
                    status=status.HTTP_200_OK
                )

            serializer = LoadSerializer(active_loads, many=True)
            return Response(
                {"hasActiveLoads": True, "loads": serializer.data},
                status=status.HTTP_200_OK
            )

        except DriverProfile.DoesNotExist:
            return Response(
                {"detail": "Driver profile not found."},
                status=status.HTTP_404_NOT_FOUND
            )


class UploadLoadImages(APIView):
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [IsAuthenticated]

    def post(self, request):
        load_id = request.data.get("loadId")  # pull loadId from request data

        if not load_id:
            return Response(
                {"detail": "loadId is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            load = Load.objects.get(id=load_id)
        except Load.DoesNotExist:
            return Response(
                {"detail": "Load not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        images = request.FILES.getlist("images")
        if not images:
            return Response(
                {"detail": "No images provided."},
                status=status.HTTP_400_BAD_REQUEST
            )

        uploaded_urls = []

        for img in images:
            obj = LoadImage.objects.create(load=load, image=img)
            uploaded_urls.append(obj.image.url)

        return Response({"uploaded_images": uploaded_urls}, status=status.HTTP_200_OK)




class DeleteLoadImageView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, image_id):
        try:
            # Get the image
            img = LoadImage.objects.get(id=image_id)

            # Optional: Check if the user has permission to delete this image
            # For example, if only the user who created the load or assigned driver can delete:
            if img.load.assigned_driver.user != request.user:
                return Response({"detail": "Not authorized to delete this image."},
                                status=status.HTTP_403_FORBIDDEN)

            # Delete the image file from storage
            img.image.delete(save=False)  # deletes the file from storage (Cloudinary/local)
            img.delete()  # deletes the DB record

            return Response({"detail": "Image deleted successfully."}, status=status.HTTP_200_OK)

        except LoadImage.DoesNotExist:
            return Response({"detail": "Image not found."}, status=status.HTTP_404_NOT_FOUND)




@login_required
def delete_load_image(request, image_id):

    image = get_object_or_404(LoadImage, id=image_id)
    load_id = image.load.id  # Keep load ID to redirect back

    # Delete the image file from storage
    image.image.delete(save=False)
    image.delete()

    messages.success(request, "Image deleted successfully.")
    return redirect("load_detail", pk=load_id)




 
def shipper_dashboard(request):
    shipper = request.user.shipperprofile
    loads = Load.objects.filter(shipper=shipper).order_by('-created_at') \
                        .prefetch_related('bids', 'assigned_driver')

    context = {"loads": loads}
    return render(request, "BrokerSide/shipper_dashboard.html", context)   


def generate_shipper_load_number():
    """
    Generate a unique load number for shipper-created loads.
    """
    while True:
        candidate = "SHP-" + "".join(random.choice(string.digits) for _ in range(6))
        if not Load.objects.filter(load_number=candidate).exists():
            return candidate


@shipper_required
def shipper_create_load(request):
    if request.method == "POST":
        shipper = request.user.shipperprofile

        pickup_city = request.POST.get("pickup_city")
        dropoff_city = request.POST.get("dropoff_city")
        pickup_date = request.POST.get("pickup_date")
        dropoff_date = request.POST.get("dropoff_date")
        distance_km = request.POST.get("distance_km")
        milage = distance_km or None
        pickup_lat = request.POST.get("pickup_lat")
        pickup_lng = request.POST.get("pickup_lng")
        dropoff_lat = request.POST.get("dropoff_lat")
        dropoff_lng = request.POST.get("dropoff_lng")
        base_price_pkr = request.POST.get("base_price_pkr") or None
        instant_price_pkr = request.POST.get("instant_price_pkr") or None
        market_status = request.POST.get("market_status", "draft")  # "draft" or "published"

        Load.objects.create(
            shipper=shipper,
            load_number=generate_shipper_load_number(),
            pickup_city=pickup_city,
            dropoff_city=dropoff_city,
            pickup_date=pickup_date,
            dropoff_date=dropoff_date,
            milage=milage,
            pickup_lat=pickup_lat,
            pickup_lng=pickup_lng,
            dropoff_lat=dropoff_lat,
            dropoff_lng=dropoff_lng,
            base_price_pkr=base_price_pkr,
            instant_price_pkr=instant_price_pkr,
            market_status=market_status,
        )
        messages.success(request, "Load created successfully.")
        return redirect("shipper_dashboard")

    return render(request, "BrokerSide/shipper_create_load.html")  




@shipper_required
def shipper_load_detail(request, load_id):
    shipper = request.user.shipperprofile
    load = get_object_or_404(Load, id=load_id, shipper=shipper)
    bids = load.bids.select_related('driver__user').order_by('-amount_pkr', 'created_at')

    context = {
        "load": load,
        "bids": bids,
    }
    return render(request, "BrokerSide/shipper_load_detail.html", context)      


@shipper_required
def shipper_accept_bid(request, bid_id):
    if request.method != "POST":
        return HttpResponseForbidden("POST required")

    shipper = request.user.shipperprofile
    bid = get_object_or_404(Bid, id=bid_id, load__shipper=shipper)

    if bid.load.market_status == 'assigned':
        messages.error(request, "This load is already assigned.")
        return redirect("shipper_load_detail", load_id=bid.load.id)

    # Accept this bid
    bid.status = 'accepted'
    bid.save()

    # Reject all others
    Bid.objects.filter(load=bid.load).exclude(id=bid.id).update(status='rejected')

    # Assign driver and update statuses
    load = bid.load
    load.assigned_driver = bid.driver
    load.market_status = 'assigned'
    load.status = 'assigned'
    load.save()

    messages.success(request, "Bid accepted and driver assigned.")
    return redirect("shipper_load_detail", load_id=load.id)    