from cloudinary_storage.storage import MediaCloudinaryStorage
from django.db import models
# Create your models here.

from django.contrib.auth.base_user import BaseUserManager

from django.contrib.auth.models import AbstractUser
# Create your models here.



class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("The Email field must be set")
        email = self.normalize_email(email)
        extra_fields.setdefault('username', email)  # fallback username
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save()
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', 'admin')
        extra_fields.setdefault('username', email)  # needed for AbstractUser

        if extra_fields.get('is_staff') is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get('is_superuser') is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(email, password, **extra_fields)







class User(AbstractUser):
    USER_ROLES = (
        ('admin', 'Admin'),
        ('customer', 'Customer'),
        ('driver', 'Driver'),
    )

    name = models.CharField(max_length=200, null=True)
    email = models.EmailField(unique=True, null=True)
    role = models.CharField(max_length=20, choices=USER_ROLES)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []  # no username

    objects = CustomUserManager()  # attach your custom manager

    groups = models.ManyToManyField(
        'auth.Group',
        related_name='custom_user_set',
        blank=True
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        related_name='custom_user_permissions_set',
        blank=True
    )




class CustomerProfile(models.Model):

    user = models.OneToOneField(User,on_delete=models.CASCADE)





class DriverProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)

    phone_number = models.CharField(max_length=20)
    email = models.EmailField(blank=True, null=True)

    def __str__(self):
        return self.user.username




class Load(models.Model):
    STATUS_CHOICES = [
        ('assigned', 'Assigned'),
        ('tracking_started', 'Tracking Started'),
        ('arrived_at_pickup', 'Arrived at Pickup'),
        ('in_transit', 'In Transit'),
        ('arrived_at_delivery', 'Arrived at Delivery'),
        ('delivered', 'Delivered'),
        ('cancelled', 'Cancelled'),
    ]



    MARKET_STATUS = [
        ('draft', 'Draft'),
        ('published', 'Published'),   # visible to drivers to bid
        ('assigned', 'Assigned'),     # bid accepted / booked
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    shipper = models.ForeignKey(
        'ShipperProfile',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='loads'
    )
    market_status = models.CharField(
        max_length=20,
        choices=MARKET_STATUS,
        default='draft'
    )

    base_price_pkr = models.IntegerField(null=True, blank=True)
    instant_price_pkr = models.IntegerField(null=True, blank=True)





    load_number = models.CharField(max_length=50, unique=True)  # New field
    pickup_city = models.CharField(max_length=100)
    dropoff_city = models.CharField(max_length=100)
    pickup_lat = models.FloatField(null=True, blank=True)
    pickup_lng = models.FloatField(null=True, blank=True)
    dropoff_lat = models.FloatField(null=True, blank=True)
    dropoff_lng = models.FloatField(null=True, blank=True)
    milage = models.IntegerField(null=True, blank=True)
    pickup_date = models.DateField(null=True, blank=True)       # New field
    dropoff_date = models.DateField(null=True, blank=True)      # New field
    created_at = models.DateTimeField(auto_now_add=True)

    assigned_driver = models.ForeignKey(
        'DriverProfile',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='loads'
    )
    is_tracking_accepted = models.BooleanField(default=False)
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default='assigned')

    def __str__(self):
        return f"Load {self.load_number} - {self.pickup_city} to {self.dropoff_city}"


class Geolocation(models.Model):
    load = models.ForeignKey(Load , related_name='geomarks',on_delete=models.CASCADE, null=True)

    lattitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9,decimal_places=6)
    address = models.CharField(max_length=255, blank=True, null=True)  # new field to store address

    created_at = models.DateTimeField(auto_now_add=True)


class LoadImage(models.Model):
    load = models.ForeignKey(Load, related_name="images", on_delete=models.CASCADE)
    image = models.ImageField(
        storage=MediaCloudinaryStorage(),  # <-- force Cloudinary storage
        upload_to="load_images/"
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Image for Load {self.load.load_number}"


class ShipperProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    company_name = models.CharField(max_length=200, blank=True, null=True)
    phone_number = models.CharField(max_length=20, blank=True, null=True)

    def __str__(self):
        return self.company_name or self.user.email        



class Bid(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected'),
        ('withdrawn', 'Withdrawn'),
    ]

    load = models.ForeignKey(Load, related_name='bids', on_delete=models.CASCADE)
    driver = models.ForeignKey(DriverProfile, related_name='bids', on_delete=models.CASCADE)
    amount_pkr = models.IntegerField()
    message = models.CharField(max_length=255, blank=True, null=True)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('load', 'driver')  # optional: one active bid per driver per load

    def __str__(self):
        return f"Bid {self.amount_pkr} PKR by {self.driver} on {self.load}"
